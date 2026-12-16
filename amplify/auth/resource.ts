import { defineAuth } from '@aws-amplify/backend'

/**
 * OpticBench authentication (AWS Amplify Gen 2 / Amazon Cognito)
 * - Email + password sign-up with 6-digit email verification code
 * - Unauthenticated guest identity remains enabled ONLY for read-only Community Gallery (PublicDesign)
 * - All private user models (OpticalDesign, DesignSnapshot, ChallengeProgress) strictly enforce allow.owner()
 */
export const auth = defineAuth({
  loginWith: {
    email: true
  },
  userAttributes: {
    preferredUsername: {
      required: false,
      mutable: true
    }
  }
})
