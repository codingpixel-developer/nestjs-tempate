// Carried as the `token_use` claim so a refresh token can never pass as an
// access token, even where both happen to share a secret.
export enum TokenUse {
  Access = 'access',
  Refresh = 'refresh',
}
