/** Règles de validation alignées sur le backend (messages en français). */

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
export const PHONE_REGEX = /^(\+212|0)[5-7]\d{8}$/;

export const normalizePhone = (phone: string) => phone.replace(/[\s.-]/g, '');

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "L'email est obligatoire.";
  if (!EMAIL_REGEX.test(email.trim())) return "Format d'email invalide.";
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Le mot de passe est obligatoire.';
  if (password.length < 8) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (!PASSWORD_REGEX.test(password)) return 'Ajoutez au moins une majuscule, une minuscule et un chiffre.';
  return undefined;
}

export function validatePhone(phone: string): string | undefined {
  if (!phone.trim()) return 'Le téléphone est obligatoire.';
  if (!PHONE_REGEX.test(normalizePhone(phone))) return 'Numéro marocain invalide (ex. 06 12 34 56 78).';
  return undefined;
}

export function validateFullName(name: string): string | undefined {
  const n = name.trim();
  if (!n) return 'Le nom complet est obligatoire.';
  if (n.length < 3) return 'Le nom doit contenir au moins 3 caractères.';
  if (n.length > 120) return 'Le nom ne doit pas dépasser 120 caractères.';
  return undefined;
}

export function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Veuillez confirmer le mot de passe.';
  if (password !== confirm) return 'Les mots de passe ne correspondent pas.';
  return undefined;
}

/** Indicateur de robustesse (0 à 4) affiché à l'inscription. */
export function passwordStrength(password: string): number {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;
  return score;
}

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export const hasErrors = (errors: Record<string, string | undefined>) => Object.values(errors).some(Boolean);
