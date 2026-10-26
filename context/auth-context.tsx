import * as SecureStore from "expo-secure-store";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import { ApiError, apiRequest, NetworkError, TimeoutError, withServerWake } from "../lib/api-client";
import { unregisterVehiclePushToken } from "../lib/notifications";
import { clearDraft, loadDraft, saveDraft } from "../lib/registration-draft";

const SESSION_KEY = "airgo-vehicle-auth-session";

export type VehicleBusiness = "driving" | "car-hire" | "dispatch";

export type VehicleUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "driver" | "partner";
  partnerType: string;
  businessName?: string;
  isApproved: boolean;
};

type AuthSession = { token: string; user: VehicleUser };
type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type RegistrationDraft = {
  business: VehicleBusiness;
  city: string;
  confirmation: string;
  documents: Record<string, string>;
  email: string;
  name: string;
  password: string;
  phone: string;
  /** Face photo chosen at sign-up (data URL); customers see it on bids and trips. */
  photo: string;
  /** Photo of the car or bike (data URL), for Airgo's checks only; customers never see it. */
  vehiclePhoto: string;
  vehicle: { colour: string; make: string; plate: string };
};

const emptyRegistration: RegistrationDraft = {
  business: "driving",
  city: "",
  confirmation: "",
  documents: {},
  email: "",
  name: "",
  password: "",
  phone: "",
  photo: "",
  vehiclePhoto: "",
  vehicle: { colour: "", make: "", plate: "" },
};

const APPLICATION_RETRY_MESSAGE =
  "We couldn’t send your application. Check your internet connection and tap Submit for review again. Your details and documents are kept.";

/**
 * Sends a sign-up (it carries several photos, so it can take a while on a mobile connection). The
 * server is woken first if it was asleep, so the upload doesn't spend its time waiting for it; the
 * upload gets two minutes; and if the connection drops it is tried once more before giving up.
 */
async function sendApplication<T>(path: string, options: { method: "POST"; body: unknown; token?: string }): Promise<T> {
  await apiRequest("version", { timeoutMs: 60_000 }).catch(() => undefined);
  const send = () => apiRequest<T>(path, { ...options, timeoutMs: 120_000 });
  try {
    return await send();
  } catch (error) {
    if (error instanceof TimeoutError) throw new Error(APPLICATION_RETRY_MESSAGE);
    if (!(error instanceof NetworkError)) throw error;
  }
  try {
    return await send();
  } catch (error) {
    if (error instanceof NetworkError || error instanceof TimeoutError) throw new Error(APPLICATION_RETRY_MESSAGE);
    throw error;
  }
}

type LoginResponse = {
  token: string;
  id?: string;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  role: string;
  partnerType?: string;
  businessName?: string;
  isApproved?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
  enrollmentRequired?: boolean;
  membershipRole?: string;
  nextAction?: string;
};

type ProfileResponse = {
  user: {
    _id?: string;
    id?: string;
    name: string;
    email: string;
    phoneNumber?: string;
    role: string;
    partnerType?: string;
    businessName?: string;
    isApproved?: boolean;
    isActive?: boolean;
    isDeleted?: boolean;
  };
};

type RegisterResponse = {
  message: string;
  role: string;
  userId: string;
  /** A new account: they must confirm their email (from the email we just sent) before signing in. */
  needsEmailVerification?: boolean;
};
type EnrollmentResponse = { message: string; membership: { app: string; role: string; status: string } };
type MessageResponse = { message: string };

type AuthContextValue = {
  login: (email: string, password: string) => Promise<VehicleUser>;
  logout: () => Promise<void>;
  registration: RegistrationDraft;
  requestPasswordReset: (email: string) => Promise<string>;
  resetRegistration: () => void;
  status: AuthStatus;
  submitRegistration: () => Promise<RegisterResponse>;
  /** An unfinished sign-up was found on the phone (e.g. Android closed the app during it). */
  hasSavedDraft: boolean;
  /** True once any saved sign-up has been read back (screens wait for it before adding to it). */
  draftReady: boolean;
  token: string | null;
  updateRegistration: (patch: Partial<RegistrationDraft>) => void;
  user: VehicleUser | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isVehicleUser(user: VehicleUser) {
  return (
    user.role === "driver" ||
    (user.role === "partner" &&
      ["car", "shuttle", "airport-shuttle"].includes(user.partnerType))
  );
}

function normalizedUser(
  input: LoginResponse | ProfileResponse["user"],
): VehicleUser {
  const login = input as LoginResponse;
  const profile = input as ProfileResponse["user"];
  const role = input.role;
  if (role !== "driver" && role !== "partner") {
    throw new ApiError(
      403,
      "This account is not authorized for the vehicle app.",
    );
  }
  const user: VehicleUser = {
    id: String(login.userId || login.id || profile._id || profile.id || ""),
    name: input.name,
    email: input.email,
    phone: login.phoneNumber || login.phone || profile.phoneNumber || "",
    role,
    partnerType: input.partnerType || "none",
    businessName: input.businessName,
    isApproved: input.isApproved === true,
  };
  if (
    !user.id ||
    !isVehicleUser(user) ||
    input.isActive === false ||
    input.isDeleted === true
  ) {
    throw new ApiError(
      403,
      "This account is not authorized for the vehicle app.",
    );
  }
  return user;
}

async function readSession() {
  if (Platform.OS === "web") {
    try {
      return window.localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(SESSION_KEY);
  } catch {
    return null;
  }
}

async function writeSession(session: AuthSession) {
  const value = JSON.stringify(session);
  if (Platform.OS === "web") {
    window.localStorage.setItem(SESSION_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, value);
}

async function deleteSession() {
  if (Platform.OS === "web") {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {}
    return;
  }
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {}
}

/** Whether a sign-up has anything worth keeping (or bringing back). */
export function hasDraftContent(draft: Partial<RegistrationDraft>) {
  return Boolean(draft.name?.trim() || draft.email?.trim() || draft.phone?.trim() || draft.photo
    || Object.keys(draft.documents || {}).length);
}

export function dashboardFor(user: VehicleUser) {
  if (user.role === "partner") return "/car-hire";
  return user.isApproved ? "/(tabs)" : "/auth/review";
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<VehicleUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [registration, setRegistration] =
    useState<RegistrationDraft>(emptyRegistration);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  // The draft is saved only after the saved one was read, and not again once it has been submitted.
  const draftLoaded = useRef(false);
  const draftSubmitted = useRef(false);

  // Bring back an unfinished sign-up (Android may have closed the app while a picker was open).
  useEffect(() => {
    void loadDraft<RegistrationDraft>().then((saved) => {
      if (saved && hasDraftContent(saved)) {
        setRegistration((current) => (hasDraftContent(current) ? current : { ...emptyRegistration, ...saved }));
        setHasSavedDraft(true);
      }
    }).finally(() => { draftLoaded.current = true; setDraftReady(true); });
  }, []);

  // Keep the sign-up saved on the phone while it is being filled in.
  useEffect(() => {
    if (!draftLoaded.current || draftSubmitted.current) return;
    const timer = setTimeout(() => {
      if (hasDraftContent(registration)) void saveDraft(registration);
      else void clearDraft();
    }, 400);
    return () => clearTimeout(timer);
  }, [registration]);

  const clearSession = useCallback(async () => {
    await unregisterVehiclePushToken(token);
    await deleteSession();
    setToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, [token]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const raw = await readSession();
      if (!raw) {
        if (active) setStatus("unauthenticated");
        return;
      }
      try {
        const saved = JSON.parse(raw) as AuthSession;
        if (!saved.token || !saved.user?.id) throw new Error("Invalid session");
        const response = await apiRequest<ProfileResponse>(
          "access/session/vehicle",
          { token: saved.token },
        );
        const currentUser = normalizedUser(response.user);
        if (!active) return;
        setUser(currentUser);
        setToken(saved.token);
        setStatus("authenticated");
        await writeSession({ token: saved.token, user: currentUser });
      } catch {
        await deleteSession();
        if (active) {
          setUser(null);
          setToken(null);
          setStatus("unauthenticated");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await withServerWake(() => apiRequest<LoginResponse>("auth/login", {
      method: "POST",
      body: { email, password, app: "vehicle" },
    }));
    if (response.enrollmentRequired) {
      throw new ApiError(
        403,
        "This Airgo account does not have vehicle access yet. Choose Become a partner to complete enrollment.",
        response,
      );
    }
    const currentUser = normalizedUser(response);
    await writeSession({ token: response.token, user: currentUser });
    setUser(currentUser);
    setToken(response.token);
    setStatus("authenticated");
    setRegistration(emptyRegistration);
    return currentUser;
  }, []);

  // Once the application is sent, the saved copy on the phone is no longer needed.
  const finishDraft = () => {
    draftSubmitted.current = true;
    setHasSavedDraft(false);
    void clearDraft();
  };

  const submitRegistration = useCallback(async () => {
    const isCarHire = registration.business === "car-hire";
    // Ride drivers, dispatch riders and car-hire owners all sign in with their own email and password.
    // (A car-hire owner's drivers get no account; the owner manages them.)
    const registrationBody: Record<string, string | object> = {
        name: registration.name.trim(),
        email: registration.email.trim().toLowerCase(),
        password: registration.password,
        phone: registration.phone.replace(/[\s()-]/g, ""),
        role: isCarHire ? "partner" : "driver",
        partnerType: isCarHire
          ? "car"
          : registration.business === "dispatch"
            ? "shuttle"
            : "none",
        businessName: isCarHire ? `${registration.name.trim()}'s car hire` : "",
        businessAddress: registration.city.trim(),
        city: registration.city.trim(),
        idDocumentDataUrl: registration.documents["Valid ID"] || "",
        // Same title the document screens store it under (with a curly apostrophe).
        driversLicenseDataUrl: registration.documents["Driver’s licence"] || registration.documents["Driver's licence"] || "",
        vehicleRegistrationDataUrl: registration.documents["Vehicle registration"] || "",
        roadworthinessDataUrl: registration.documents["Roadworthiness certificate"] || "",
        insuranceDataUrl: registration.documents["Vehicle insurance"] || "",
        profileImageDataUrl: registration.documents["Owner photo"] || registration.photo || "",
        vehiclePhotoDataUrl: isCarHire ? "" : registration.vehiclePhoto || "",
        vehicle: registration.vehicle,
        app: "vehicle",
    };
    try {
      const created = await sendApplication<RegisterResponse>("auth/register", {
        method: "POST",
        body: registrationBody,
      });
      finishDraft();
      return { ...created, needsEmailVerification: true };
    } catch (error) {
      const payload = error instanceof ApiError && error.data && typeof error.data === "object"
        ? error.data as { code?: string }
        : undefined;
      if (!(error instanceof ApiError) || error.status !== 409 || payload?.code !== "ACCOUNT_EXISTS") throw error;

      let authenticated: LoginResponse;
      try {
        authenticated = await apiRequest<LoginResponse>("auth/login", {
          method: "POST",
          body: {
            email: registrationBody.email,
            password: registration.password,
            app: "vehicle",
          },
        });
      } catch (loginError) {
        const loginPayload =
          loginError instanceof ApiError &&
          loginError.data &&
          typeof loginError.data === "object"
            ? (loginError.data as { code?: string; message?: string })
            : undefined;
        if (
          loginError instanceof ApiError &&
          (loginPayload?.code === "INVALID_CREDENTIALS" ||
            loginError.message.toLowerCase().includes("invalid credentials"))
        ) {
          throw new ApiError(
            409,
            "An Airgo account already uses this email. Enter that account’s existing password, or reset it from the sign-in screen, then submit again.",
            loginError.data,
          );
        }
        throw loginError;
      }
      if (!authenticated.token || !authenticated.enrollmentRequired) {
        throw new ApiError(409, "This account already has vehicle access. Sign in instead.", authenticated);
      }
      const enrollmentRole = registration.business === "car-hire"
        ? "car-hire-partner"
        : registration.business === "dispatch"
          ? "dispatcher"
          : "driver";
      const enrolled = await sendApplication<EnrollmentResponse>("access/enroll", {
        method: "POST",
        token: authenticated.token,
        body: { ...registrationBody, role: enrollmentRole },
      });
      finishDraft();
      return {
        message: enrolled.message,
        role: enrollmentRole,
        userId: authenticated.userId || authenticated.id || "",
        // An existing Airgo account has already confirmed its email.
        needsEmailVerification: false,
      };
    }
  }, [registration]);

  const requestPasswordReset = useCallback(async (email: string) => {
    const response = await withServerWake(() => apiRequest<MessageResponse>("auth/forgot-password", {
      method: "POST",
      body: { email: email.trim().toLowerCase(), app: "vehicle" },
    }));
    return response.message;
  }, []);

  const updateRegistration = useCallback(
    (patch: Partial<RegistrationDraft>) => {
      draftSubmitted.current = false;
      setRegistration((current) => ({ ...current, ...patch }));
    },
    [],
  );

  const resetRegistration = useCallback(() => {
    setHasSavedDraft(false);
    void clearDraft();
    setRegistration(emptyRegistration);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      login,
      logout: clearSession,
      registration,
      requestPasswordReset,
      resetRegistration,
      status,
      submitRegistration,
      hasSavedDraft,
      draftReady,
      token,
      updateRegistration,
      user,
    }),
    [
      clearSession,
      login,
      registration,
      requestPasswordReset,
      resetRegistration,
      status,
      submitRegistration,
      hasSavedDraft,
      draftReady,
      token,
      updateRegistration,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
