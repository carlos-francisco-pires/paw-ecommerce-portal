// Used by `ng build` (production configuration) through fileReplacements in
// angular.json. The relative URL sends the API calls to the same origin that
// serves the frontend, so the host only needs to forward /api and /uploads to
// the backend (reverse proxy or rewrite rule) and no address is fixed here.
export const environment = {
  production: true,
  apiUrl: '/api',
};
