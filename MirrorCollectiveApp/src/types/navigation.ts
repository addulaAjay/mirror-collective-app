import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { QuizAnswers as RRQuizAnswers } from '@features/reflection-room/api/types';

type ArchetypeRouteParams = {
  archetype: {
    name: string;
    title: string;
    description: string;
    image: any;
  };
  quizResult?: any;
};

export type RootStackParamList = {
  Splash: undefined;
  TermsAndConditions: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  };
  StartFreeTrial: undefined;
  AddStorage: undefined;
  MirrorEcho: undefined;
  ReflectionRoom: undefined;
  ReflectionRoomCommingsoon: undefined;
  ReflectionRoomQuiz: undefined;
  ReflectionRoomLoading: { answers: RRQuizAnswers };
  ReflectionRoomTodaysMotif:
    | { error?: boolean; errorCode?: string }
    | undefined;
  ReflectionRoomEchoSignature: undefined;
  ReflectionRoomEchoMap: undefined;
  ReflectionRoomMirrorMoment: undefined;
  ReflectionRoomCore: undefined;
  /** `completionId` of the accepted completion (not read by the screen). */
  ReflectionRoomPracticeComplete: { completionId: string } | undefined;
  MirrorCodeLibrary: undefined;
  TheMirrorPledge: undefined;
  /** Mirror Pledge V2 home (flag mirror_pledge_enabled). */
  MirrorPledgeHome: undefined;
  /** Mirror Pledge Ledger ("THE MIRROR PLEDGE"), variant from /state. */
  MirrorPledgeLedger: undefined;
  /** Mirror Pledge All Causes + vote confirm overlay. */
  MirrorPledgeCauses: undefined;
  /** Vote stored; `alreadyVotedFor` names an earlier, different vote. */
  MirrorPledgeVoteConfirmation: { alreadyVotedFor: string | null } | undefined;
  /** Vote request failed; TRY AGAIN re-sends this attempt (same key). */
  MirrorPledgeVoteError: {
    cycleId: string;
    causeId: string;
    idempotencyKey: string;
    causeName: string;
  };
  About: undefined;
  FAQ: undefined;
  Profile: undefined;
  MySubscription: undefined;
  MirrorAnimation: undefined;
  EnterMirror: undefined;
  AppVideo: undefined;
  TalkToMirror: undefined;
  // Soul Ping landing screen — opened by tapping a Soul Ping push. Content is
  // carried in params from the notification so the screen renders without a
  // fetch (a GET feed endpoint lands in a later phase).
  SoulPing:
    | { pingId?: string; category?: string; title?: string; body?: string }
    | undefined;
  Login: undefined;
  MirrorChat: undefined;
  SignUp: undefined;
  VerifyEmail:
    | {
        email?: string;
        fullName?: string;
        password?: string;
        termsAcceptedAt?: string;
      }
    | undefined;
  ForgotPassword: undefined;
  ResetPassword: { email: string };
  QuizWelcome: undefined;
  QuizTuning: ArchetypeRouteParams;
  QuizQuestions: undefined;
  Archetype: ArchetypeRouteParams;
  // DEV-only: button visual QA + blur tuning. Wire-up in App.tsx is gated by __DEV__.
  ButtonShowcase: undefined;
  // Echo Vault Screens
  MirrorEchoVaultHome: undefined;
  MirrorEchoVaultLibrary: undefined;
  EchoInboxScreen: undefined;
  NewEchoVault: undefined;
  // prefillContent: seed the compose flow with text (e.g. saving a MirrorGPT
  // reply into a new Echo). Threaded through to CreateEchoScreen.initialContent.
  NewEchoScreen: { prefillContent?: string } | undefined;
  NewEchoCompose: {
    title: string;
    category: string;
    mode: 'text' | 'audio' | 'video';
    recipient: any;
  };
  NewEchoComposeScreen: {
    mode?: 'text' | 'audio' | 'video';
    recipientName?: string;
    title?: string;
    category?: string;
    hasRecipient?: boolean;
    recipientId?: string;
    recipient?: any;
    guardianId?: string;
    guardianName?: string;
    lockDate?: string;
    unlockOnDeath?: boolean;
    /** Edit mode: pre-fill compose with existing echo and PATCH on save */
    editEchoId?: string;
    initialContent?: string;
    /**
     * Optional "Letter to Recipient" cover note, forwarded from the recipient
     * picker step. Sent as `letter_to_recipient` on the create / update PATCH
     * so it persists alongside the echo.
     */
    letterToRecipient?: string;
  };
  /**
   * Unified "Create an Echo" compose screen (new design, Figma 7544:1873).
   * Message + multiple attachments (photo/video/voice/file). Params mirror
   * NewEchoComposeScreen's create-flow fields (no mode — attachments drive type).
   */
  CreateEchoScreen: {
    title?: string;
    category?: string;
    recipientId?: string;
    recipientName?: string;
    /**
     * Multi-recipient send. Present only when more than one was chosen;
     * recipientId/recipientName still carry the first, so existing header and
     * label code keeps working untouched.
     */
    recipientIds?: string[];
    recipientNames?: string[];
    guardianId?: string;
    lockDate?: string;
    unlockOnDeath?: boolean;
    letterToRecipient?: string;
    /** Edit mode: load this draft's message + attachments and PATCH on save. */
    editEchoId?: string;
    initialContent?: string;
    /** View (read-only) mode: load + display message + all attachments. */
    viewEchoId?: string;
  };
  NewEchoAudioScreen: {
    recipientId?: string;
    recipientName?: string;
    title?: string;
    category?: string;
  };
  NewEchoVideoScreen: {
    recipientId?: string;
    recipientName?: string;
    title?: string;
    category?: string;
  };
  ManageGuardianScreen: undefined;
  ManageRecipientScreen: undefined;
  ChooseGuardianScreen: {
    title: string;
    category: string;
    mode: 'text' | 'audio' | 'video';
    recipientId: string;
    recipientName: string;
    lockDate?: string;
    unlockOnDeath?: boolean;
  };
  ChooseRecipientScreen: {
    // Create-flow fields (used when the screen is reached from the new-echo
    // wizard). Optional because the same screen is also reused as the first
    // step of the edit flow, where the title/category/mode come from the
    // existing echo (passed via prefill props).
    title?: string;
    category?: string;
    mode?: 'text' | 'audio' | 'video';
    /**
     * Edit-mode plumbing — when `editEchoId` is set the screen runs in
     * "edit existing echo" mode: it pre-populates the picker with the
     * echo's current recipient + lock date, and on Next it navigates to
     * NewEchoComposeScreen with `editEchoId` so the compose step PATCHes
     * the existing echo instead of creating a new one. The end-to-end
     * trip matches the create flow (Recipient → Compose → Save) which is
     * the consistency property the UX was designed around.
     */
    editEchoId?: string;
    prefillRecipient?: {
      recipient_id: string;
      name: string;
      email: string;
      motif?: string;
      profile_image_url?: string;
    };
    prefillLockDate?: string; // ISO 8601
    /**
     * Existing echo body for text echoes. Forwarded to NewEchoComposeScreen
     * as `initialContent` so the compose step opens with the user's prior
     * text already in the editor — same prefill pattern the create flow uses
     * when bouncing the user back to make changes.
     */
    prefillContent?: string;
    /**
     * Existing "Letter to Recipient" cover note. Hydrates the notes field in
     * the picker on mount and is forwarded to compose so it persists on save.
     */
    prefillLetter?: string;
  };
  AddNewProfileScreen:
    | {
        mode?: 'recipient' | 'guardian';
        // When present, the screen is in edit mode: name/email are shown
        // read-only and only the photo can be changed (picture-only edit).
        editRecipient?: {
          recipient_id: string;
          name: string;
          email: string;
          profile_image_url?: string;
        };
      }
    | undefined;
};

export type ScreenName = keyof RootStackParamList;

export type LoginScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'Login'
>;
