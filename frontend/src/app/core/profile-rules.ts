// Profile rules shared by the profile form.
// Keep in sync with the PATCH /api/users/me validation in backend/controllers/userController.js.
export const NOME_MAX_LENGTH = 100;
export const MORADA_MAX_LENGTH = 200;
// Optional leading "+", then 9 to 15 digits; spaces are allowed between digits.
export const TELEFONE_PATTERN = /^\+?(\s*\d){9,15}\s*$/;
