import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import createAgoraRtcEngine, {
  ChannelProfileType,
  ClientRoleType,
  ConnectionStateType,
  type IRtcEngine,
  type IRtcEngineEventHandler,
} from 'react-native-agora';

/** What the server returns for joining a call's voice channel. */
export type VoiceJoinDetails = { appId: string; channel: string; uid: number; token: string };

export async function ensureMicrophonePermission() {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Allow microphone',
    message: 'Airgo needs your microphone so you can talk on in-app calls.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** One Agora voice channel: join, mute, speaker, and whether the other person is on the line. */
export function useVoiceChannel() {
  const engine = useRef<IRtcEngine | null>(null);
  const events = useRef<IRtcEngineEventHandler | null>(null);
  const [joined, setJoined] = useState(false);
  const [remoteJoined, setRemoteJoined] = useState(false);
  const [remoteLeft, setRemoteLeft] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [error, setError] = useState('');

  const leave = useCallback(() => {
    const current = engine.current;
    engine.current = null;
    if (current) {
      try {
        if (events.current) current.unregisterEventHandler(events.current);
        current.leaveChannel();
        current.release();
      } catch (caught) {
        console.warn('Leaving call failed:', caught);
      }
    }
    events.current = null;
    setJoined(false);
  }, []);

  const join = useCallback(async (details: VoiceJoinDetails) => {
    if (engine.current) return true;
    setError('');
    if (!details.appId || !details.token) {
      setError('In-app calls are not available right now.');
      return false;
    }
    if (!(await ensureMicrophonePermission())) {
      setError('Allow microphone access in your phone settings to make calls.');
      return false;
    }
    try {
      const rtc = createAgoraRtcEngine();
      rtc.initialize({ appId: details.appId, channelProfile: ChannelProfileType.ChannelProfileCommunication });
      const handler: IRtcEngineEventHandler = {
        onJoinChannelSuccess: () => setJoined(true),
        onUserJoined: () => {
          setRemoteJoined(true);
          setRemoteLeft(false);
        },
        onUserOffline: () => setRemoteLeft(true),
        onConnectionStateChanged: (_connection, state) => {
          if (state === ConnectionStateType.ConnectionStateFailed) setError('The call lost its connection.');
        },
      };
      rtc.registerEventHandler(handler);
      rtc.enableAudio();
      rtc.setDefaultAudioRouteToSpeakerphone(false);
      const result = rtc.joinChannel(details.token, details.channel, details.uid, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: false,
        autoSubscribeAudio: true,
        autoSubscribeVideo: false,
      });
      engine.current = rtc;
      events.current = handler;
      if (result < 0) throw new Error(`Agora join failed (${result})`);
      return true;
    } catch (caught) {
      console.warn('Joining call failed:', caught);
      leave();
      setError('Could not connect the call. Check your internet and try again.');
      return false;
    }
  }, [leave]);

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      engine.current?.muteLocalAudioStream(!current);
      return !current;
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    setSpeaker((current) => {
      engine.current?.setEnableSpeakerphone(!current);
      return !current;
    });
  }, []);

  // Always hang up the audio when the call screen goes away.
  useEffect(() => leave, [leave]);

  return { error, join, joined, leave, muted, remoteJoined, remoteLeft, speaker, toggleMute, toggleSpeaker };
}
