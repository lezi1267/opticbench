import { defineBackend } from '@aws-amplify/backend'
import { auth } from './auth/resource'
import { data } from './data/resource'

/**
 * OpticBench Full-Stack Backend (AWS Amplify Gen 2)
 */
defineBackend({
  auth,
  data
})
