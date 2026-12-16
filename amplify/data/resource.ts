import { type ClientSchema, a, defineData } from '@aws-amplify/backend'

/**
 * OpticBench Data Schema (AWS Amplify Gen 2 / AppSync + DynamoDB)
 *
 * Security separation:
 * - OpticalDesign, DesignSnapshot, ChallengeProgress: STRICTLY owner-private (allow.owner() via Cognito userPool).
 *   Anonymous visitors and other signed-in users can never read or modify private benches.
 * - PublicDesign: Dedicated Community Gallery table containing ONLY explicitly published designs,
 *   readable by guests (identityPool) and signed-in users (userPool), and writable/deletable only by the owner.
 */
const schema = a.schema({
  OpticalDesign: a
    .model({
      authorName: a.string().required(),
      slug: a.string().required(),
      title: a.string().required(),
      description: a.string(),
      category: a.string().required(),
      prescriptionJson: a.json().required(),
      metricsJson: a.json(),
      isPublic: a.boolean().default(false),
      publicDesignId: a.string(),
      forkedFromId: a.string(),
      forkCount: a.integer().default(0)
    })
    .secondaryIndexes((index) => [index('slug').queryField('listOpticalDesignsBySlug')])
    .authorization((allow) => [allow.owner()]),

  PublicDesign: a
    .model({
      sourceDesignId: a.string(),
      authorName: a.string().required(),
      slug: a.string().required(),
      title: a.string().required(),
      description: a.string(),
      category: a.string().required(),
      prescriptionJson: a.json().required(),
      metricsJson: a.json(),
      forkedFromId: a.string(),
      forkCount: a.integer().default(0)
    })
    .secondaryIndexes((index) => [index('slug').queryField('listPublicDesignsBySlug')])
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.guest().to(['read'])
    ]),

  DesignSnapshot: a
    .model({
      designId: a.string().required(),
      label: a.string().required(),
      prescriptionJson: a.json().required(),
      metricsJson: a.json()
    })
    .secondaryIndexes((index) => [index('designId').queryField('listSnapshotsByDesignId')])
    .authorization((allow) => [allow.owner()]),

  ChallengeProgress: a
    .model({
      challengeId: a.string().required(),
      completed: a.boolean().required(),
      bestRmsUm: a.float(),
      bestLcaMm: a.float(),
      bestPrescriptionJson: a.json(),
      completedAt: a.datetime()
    })
    .secondaryIndexes((index) => [index('challengeId').queryField('listProgressByChallengeId')])
    .authorization((allow) => [allow.owner()])
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool'
  }
})
