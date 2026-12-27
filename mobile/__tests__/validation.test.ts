import { passwordStrength, validateConfirm, validateEmail, validatePassword, validatePhone } from '../src/utils/validation';

describe('validation', () => {
  it('valide les emails', () => {
    expect(validateEmail('fatima@exemple.ma')).toBeUndefined();
    expect(validateEmail('')).toBe("L'email est obligatoire.");
    expect(validateEmail('pas-un-email')).toBe("Format d'email invalide.");
  });

  it('applique la politique de mot de passe du backend', () => {
    expect(validatePassword('Tariqi2026')).toBeUndefined();
    expect(validatePassword('court')).toBeDefined();
    expect(validatePassword('sansmajuscule1')).toBeDefined();
  });

  it('accepte les numéros marocains', () => {
    expect(validatePhone('06 12 34 56 78')).toBeUndefined();
    expect(validatePhone('+212712345678')).toBeUndefined();
    expect(validatePhone('0812345678')).toBeDefined();
  });

  it('vérifie la confirmation', () => {
    expect(validateConfirm('Abcdefg1', 'Abcdefg1')).toBeUndefined();
    expect(validateConfirm('Abcdefg1', 'Abcdefg2')).toBe('Les mots de passe ne correspondent pas.');
  });

  it('calcule la robustesse', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('Tariqi2026!')).toBe(4);
  });
});
