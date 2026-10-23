import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { faceUrl } from "../lib/media-url";

/** First letters of the first two names, e.g. "John Doe" → "JD". */
export function initialsOf(name?: string | null) {
  return (name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "A";
}

/**
 * The driver's profile photo in a round frame. Shows their initials until a photo is added, and also
 * if the photo cannot be loaded, so the circle is never left blank.
 */
export function DriverAvatar({ name, photo, style, textStyle, size = 256 }: {
  name?: string | null;
  /** The photo's address as the server returns it (Cloudinary, /uploads/… or a local file). */
  photo?: string | null;
  /** The circle: its size, shape and background. */
  style?: StyleProp<ViewStyle>;
  /** The initials' text style. */
  textStyle?: StyleProp<TextStyle>;
  /** Pixels to download (twice the circle's size is plenty). */
  size?: number;
}) {
  const uri = photo?.startsWith("file:") || photo?.startsWith("data:") ? photo : faceUrl(photo, size);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const showPhoto = Boolean(uri) && !failed;

  return (
    <View style={[style, local.frame]}>
      {showPhoto ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={name ? `${name}'s photo` : "Profile photo"}
        />
      ) : (
        <Text style={textStyle}>{initialsOf(name)}</Text>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  frame: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
