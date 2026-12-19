// @visual-qa echo-recipient-edit
/**
 * Add New Profile Screen
 * Figma: Design-Master-File → Add Profile (780:1147)
 *
 * Layout:
 *   LogoHeader
 *   Header row: ← | ADD PROFILE | spacer
 *   Subtitle — "Personalize your echo with a photo of the intended recipient/guardian."
 *   Photo circle (186×186) — "Add Image +" taps open gallery; shows photo when selected
 *   Name field — TextInputField
 *   Email field — TextInputField
 *   ADD button — Button primary
 *
 * Image flow:
 *   1. User taps circle → launchImageLibrary from react-native-image-picker
 *   2. Selected photo shown in circle (URI stored in state)
 *   3. getUploadUrl('image/jpeg', undefined, 'profile') → presigned S3 URL (no echoId needed)
 *   4. uploadMedia(upload_url, localUri) → PUT to S3
 *   5. Public media_url stored as profile_image_url on recipient via addRecipient
 *   6. EchoVaultLibraryScreen reads recipient.profile_image_url → shows in EchoAvatar
 *
 * Edit mode (route.params.editRecipient): name, email and photo are editable.
 * SAVE sends only the changed fields to PATCH /api/recipients/{id}; a new photo
 * is uploaded only if one was picked. An email change is confirmed first —
 * every undelivered echo goes to the new address. On success we go back and
 * ManageRecipientScreen refetches on focus (the server may return a new
 * recipient_id after an email change, so local state is never patched).
 */

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageStyle,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import BackgroundWrapper from '@components/BackgroundWrapper';
import Button from '@components/Button/Button';
import LogoHeader from '@components/LogoHeader';
import TextInputField from '@components/TextInputField';
import { echoApiService } from '@services/api/echo';
import { authEvents } from '@services/authEvents';
import {
  borderWidth,
  fontFamily,
  fontSize,
  fontWeight,
  moderateScale,
  palette,
  scale,
  spacing,
  textShadow,
  verticalScale,
} from '@theme';
import type { RootStackParamList } from '@types';
import { pickProfilePhoto } from '@utils/media/pickProfilePhoto';
import {
  RECIPIENT_NAME_MAX_LENGTH,
  buildRecipientUpdate,
  hasIdentityChanges,
  isEmailChanged,
  recipientSaveErrorMessage,
  validateRecipientFields,
} from '@utils/recipientForm';

/**
 * Room kept between the focused field and the keyboard. Large enough that,
 * while typing the name, the email field and the ADD/SAVE button stay visible
 * (email label + field + two section gaps + button, plus margin; checked on iPhone SE).
 */
export const RECIPIENT_FORM_KEYBOARD_CLEARANCE = verticalScale(260);

type Props = NativeStackScreenProps<RootStackParamList, 'AddNewProfileScreen'>;

// ── Back arrow ────────────────────────────────────────────────────────────────
// Uses the shared `back-arrow.png` asset so the glyph is pixel-aligned with
// every other echoVault screen. Inline Material arrow_back SVG only fills
// ~67% of its 24-unit viewBox, rendering visibly smaller than the PNG.
const BackIcon: React.FC = () => (
  <Image
    source={require('@assets/back-arrow.png')}
    style={styles.backArrowImg}
    resizeMode="contain"
  />
);

const CIRCLE = scale(186);

const AddNewProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const editRecipient = route.params?.editRecipient;
  const isEdit = !!editRecipient;
  const mode = route.params?.mode ?? 'recipient';
  const isGuardian = mode === 'guardian';

  const [name, setName] = useState(editRecipient?.name ?? '');
  const [email, setEmail] = useState(editRecipient?.email ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // In edit mode, show the existing photo until the user picks a new one.
  const displayImageUri =
    photoUri ?? (isEdit ? editRecipient?.profile_image_url ?? null : null);

  const handlePickImage = async () => {
    // Native crop / zoom / adjust → returns a cropped JPEG ready to upload.
    const photo = await pickProfilePhoto();
    if (photo) setPhotoUri(photo.uri);
  };

  const hasChanges =
    isEdit &&
    (!!photoUri ||
      hasIdentityChanges(
        { name: editRecipient.name, email: editRecipient.email },
        { name, email },
      ));

  const handleAdd = async () => {
    const problem = validateRecipientFields(name, email);
    if (problem) {
      Alert.alert('Required', problem);
      return;
    }
    try {
      setLoading(true);

      // Upload profile photo → S3 before saving the recipient.
      // Reuses getUploadUrl (upload_type:'profile', no echoId) + uploadMedia —
      // the same pipeline as echo audio/video, no separate endpoint needed.
      let profileImageUrl: string | undefined;
      if (photoUri) {
        const urlRes = await echoApiService.getUploadUrl(
          'image/jpeg',
          undefined,
          'profile',
        );
        if (!urlRes.success || !urlRes.data) {
          throw new Error(urlRes.error ?? 'Could not get image upload URL');
        }
        await echoApiService.uploadMedia(
          urlRes.data.upload_url,
          photoUri,
          'image/jpeg',
        );
        profileImageUrl = urlRes.data.media_url; // public S3 URL stored on the profile
      }

      const response = isGuardian
        ? await echoApiService.addGuardian({
            name: name.trim(),
            email: email.trim(),
            ...(profileImageUrl ? { profile_image_url: profileImageUrl } : {}),
          })
        : await echoApiService.addRecipient({
            name: name.trim(),
            email: email.trim(),
            ...(profileImageUrl ? { profile_image_url: profileImageUrl } : {}),
          });

      if (response.success) {
        Alert.alert(
          'Success',
          `${isGuardian ? 'Guardian' : 'Recipient'} added successfully`,
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        );
      } else if (!authEvents.isSubscriptionRedirectInFlight()) {
        // Suppressed when the API layer just signalled a lapsed subscription:
        // App.tsx is already pushing the paywall, and presenting an alert
        // mid-transition is a hard crash on iOS. The paywall explains the
        // situation better than this alert would. See the 2026-10-11 incident.
        Alert.alert(
          'Error',
          response.error ||
            `Failed to add ${isGuardian ? 'guardian' : 'recipient'}`,
        );
      }
    } catch (err: any) {
      if (!authEvents.isSubscriptionRedirectInFlight()) {
        Alert.alert('Error', err?.message ?? 'An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  // Edit mode: upload a newly picked photo (if any), then PATCH only the
  // fields that changed.
  const saveEdit = async () => {
    if (!editRecipient) return;
    try {
      setLoading(true);
      let profileImageUrl: string | undefined;
      if (photoUri) {
        const urlRes = await echoApiService.getUploadUrl(
          'image/jpeg',
          undefined,
          'profile',
        );
        if (!urlRes.success || !urlRes.data) {
          throw new Error(urlRes.error ?? 'Could not get image upload URL');
        }
        await echoApiService.uploadMedia(
          urlRes.data.upload_url,
          photoUri,
          'image/jpeg',
        );
        profileImageUrl = urlRes.data.media_url;
      }
      const changes = buildRecipientUpdate(
        { name: editRecipient.name, email: editRecipient.email },
        { name, email, profileImageUrl },
      );
      const response = await echoApiService.updateRecipient(
        editRecipient.recipient_id,
        changes,
      );
      if (response.success) {
        Alert.alert('Success', 'Recipient updated', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else if (!authEvents.isSubscriptionRedirectInFlight()) {
        // Same paywall race as handleAdd — this path hits the entitlement
        // guard too, via getUploadUrl or updateRecipient.
        Alert.alert('Error', recipientSaveErrorMessage(response));
      }
    } catch (err: any) {
      if (!authEvents.isSubscriptionRedirectInFlight()) {
        Alert.alert('Error', err?.message ?? 'An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!editRecipient) return;
    if (!hasChanges) {
      Alert.alert('No change', 'Edit the name, email or photo to update.');
      return;
    }
    const problem = validateRecipientFields(name, email);
    if (problem) {
      Alert.alert('Required', problem);
      return;
    }
    if (isEmailChanged(editRecipient.email, email)) {
      Alert.alert(
        'Change email?',
        `Future echoes for ${name.trim()} will go to ${email.trim()}. ` +
          'Echoes already delivered are not affected.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Change email',
            onPress: () => {
              saveEdit();
            },
          },
        ],
      );
      return;
    }
    saveEdit();
  };

  return (
    <BackgroundWrapper style={styles.bg} scrollable>
      <SafeAreaView style={styles.safe}>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle="light-content"
        />
        <LogoHeader navigation={navigation} />

        <KeyboardAwareScrollView
          style={styles.kav}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bottomOffset={RECIPIENT_FORM_KEYBOARD_CLEARANCE}
        >
          <View style={styles.content}>
            {/* ── Header row ──────────────────────────────────────────── */}
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backBtn}
                accessibilityRole="button"
              >
                <BackIcon />
              </TouchableOpacity>
              {/* Heading M: Cormorant Regular 28/32, gold, glow */}
              <Text style={styles.screenTitle}>
                {isEdit
                  ? 'EDIT PROFILE'
                  : isGuardian
                  ? 'ADD GUARDIAN'
                  : 'ADD PROFILE'}
              </Text>
              <View style={styles.headerSpacer} />
            </View>

            {/* ── Subtitle ─────────────────────────────────────────────── */}
            {/* Body S Regular: Inter 16/24, #fdfdf9, center */}
            <Text style={styles.subtitle}>
              Personalize your echo with a photo of the intended
              recipient/guardian.
            </Text>

            {/* ── Photo circle ──────────────────────────────────────────── */}
            {/*
                Figma: 186×186 circle, gold border 0.5px, gold glow shadow.
                "Add Image +" when empty, shows photo when selected.
                Tap → opens device gallery (react-native-image-picker).
              */}
            <TouchableOpacity
              style={styles.photoCircle}
              activeOpacity={0.85}
              onPress={handlePickImage}
              accessibilityRole="button"
              accessibilityLabel="Add photo from gallery"
            >
              {displayImageUri ? (
                <>
                  <Image
                    source={{ uri: displayImageUri }}
                    style={styles.photoImg}
                    resizeMode="cover"
                  />
                  {isEdit ? (
                    <View style={styles.photoOverlay}>
                      <Text style={styles.addImageText}>Edit Image +</Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <Text style={styles.addImageText}>
                  {isEdit ? 'Edit Image +' : 'Add Image +'}
                </Text>
              )}
            </TouchableOpacity>

            {/* ── Name ─────────────────────────────────────────────────── */}
            <TextInputField
              label="Name"
              placeholder={isGuardian ? 'Enter name' : 'Enter name'}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={RECIPIENT_NAME_MAX_LENGTH}
              placeholderAlign="left"
            />

            {/* ── Email ────────────────────────────────────────────────── */}
            <TextInputField
              label="Email Address" // Figma 7767-5632
              placeholder={isGuardian ? 'Enter email' : 'Enter email'}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              placeholderAlign="left"
            />

            {/* ── ADD button ───────────────────────────────────────────── */}
            {loading ? (
              <ActivityIndicator
                color={palette.gold.DEFAULT}
                style={{ marginTop: verticalScale(8) }}
              />
            ) : (
              <Button
                variant="primary"
                size="L"
                title={isEdit ? 'SAVE' : 'ADD'}
                onPress={isEdit ? handleSave : handleAdd}
                active={isEdit ? hasChanges : !!(name.trim() && email.trim())}
              />
            )}
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </BackgroundWrapper>
  );
};

export default AddNewProfileScreen;

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create<{
  bg: ViewStyle;
  safe: ViewStyle;
  kav: ViewStyle;
  scrollContent: ViewStyle;
  content: ViewStyle;
  headerRow: ViewStyle;
  backBtn: ViewStyle;
  backArrowImg: ImageStyle;
  screenTitle: TextStyle;
  headerSpacer: ViewStyle;
  subtitle: TextStyle;
  photoCircle: ViewStyle;
  photoImg: ImageStyle;
  photoOverlay: ViewStyle;
  addImageText: TextStyle;
}>({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1, width: '100%' },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: verticalScale(spacing.xxxl),
  },
  content: {
    paddingHorizontal: scale(spacing.xl), // 24px
    paddingTop: verticalScale(spacing.l),
    gap: verticalScale(spacing.xl), // 24px between sections
    alignItems: 'center',
  },

  // ── Header ─────────────────────────────────────────────────────────────────
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  backBtn: {
    width: scale(44),
    height: scale(44),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  backArrowImg: {
    width: scale(20),
    height: scale(20),
    tintColor: palette.gold.DEFAULT,
  },
  // Heading M: Cormorant Regular 28/32, #f2e1b0, glow
  screenTitle: {
    fontFamily: fontFamily.heading,
    fontSize: moderateScale(fontSize['2xl']),
    fontWeight: fontWeight.regular,
    lineHeight: moderateScale(32),
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    flex: 1,
    textShadowColor: 'rgba(240,212,168,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerSpacer: { width: scale(44) },

  // ── Subtitle ────────────────────────────────────────────────────────────────
  // Body S Regular: Inter 16/24, #fdfdf9, center
  subtitle: {
    fontFamily: fontFamily.body,
    fontWeight: fontWeight.regular,
    fontSize: moderateScale(fontSize.s),
    lineHeight: moderateScale(24),
    color: palette.gold.subtlest,
    textAlign: 'center',
    width: '100%',
  },

  // ── Photo circle ────────────────────────────────────────────────────────────
  // Figma: 186×186, gold border 0.5px, glow shadow 0 0 25px rgba(229,214,176,0.3)
  photoCircle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: borderWidth.thin, // 0.5px
    borderColor: palette.gold.warm, // gold warm
    backgroundColor: 'rgba(229,214,176,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    // Glow
    boxShadow: '0px 0px 25px 0px rgba(229,214,176,0.3)',
    shadowColor: palette.gold.warm,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 25,
    elevation: 8,
  },
  photoImg: {
    width: '100%',
    height: '100%',
    borderRadius: CIRCLE / 2,
  },
  // Edit mode: darkened scrim + "Edit Image +" over the existing photo.
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: CIRCLE / 2,
  },
  // "Add Image +" — Heading XS: Cormorant Regular 20/24, gold
  addImageText: {
    fontFamily: fontFamily.heading,
    fontSize: moderateScale(fontSize.l), // 20px
    fontWeight: fontWeight.regular,
    lineHeight: moderateScale(24),
    color: palette.gold.DEFAULT,
    textAlign: 'center',
    textShadowColor: textShadow.warmGlow.color,
    textShadowOffset: textShadow.warmGlow.offset,
    textShadowRadius: textShadow.warmGlow.radius,
  },
});
