/**
 * auth-service's actual web return URL for Google sign-in: <site>/auth/google/callback#access_token=…
 * Same page as /login/google (either address works); the tokens in the fragment become httpOnly cookies.
 */
export { metadata, default } from "../../../login/google/page";
