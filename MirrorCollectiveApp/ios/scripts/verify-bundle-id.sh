#!/bin/sh
# Fails the build when a configuration's bundle id isn't the one its backend
# mapping expects (src/constants/config/environment.ts):
#   Release -> com.themirrorcollective.mirror       (App Store, production API)
#   Beta    -> com.themirrorcollective.mirror.beta  (TestFlight-only, staging API)
# Runs as an Xcode build phase, so it also covers Organizer archives.
set -eu
case "${CONFIGURATION}" in
  Release) expected="com.themirrorcollective.mirror" ;;
  Beta) expected="com.themirrorcollective.mirror.beta" ;;
  *) exit 0 ;;
esac
if [ "${PRODUCT_BUNDLE_IDENTIFIER}" != "${expected}" ]; then
  echo "error: ${CONFIGURATION} must build ${expected}, not ${PRODUCT_BUNDLE_IDENTIFIER}. The bundle id decides which backend the app talks to."
  exit 1
fi
echo "${CONFIGURATION}: ${PRODUCT_BUNDLE_IDENTIFIER} OK"
