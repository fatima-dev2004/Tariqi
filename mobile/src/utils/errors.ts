import axios from 'axios';
import type { ApiErrorBody } from '../types';

export interface AppError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
  notConfigured: boolean;
  offline: boolean;
}

/** Convertit toute erreur (Axios, réseau, inattendue) en message clair en français. */
export function toAppError(err: unknown): AppError {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return {
        status: 0,
        code: 'NETWORK',
        message:
          err.code === 'ECONNABORTED'
            ? 'Le serveur met trop de temps à répondre. Réessayez.'
            : 'Impossible de joindre le serveur TARIQI. Vérifiez votre connexion et l’adresse de l’API.',
        fieldErrors: {},
        notConfigured: false,
        offline: true,
      };
    }
    const body = err.response.data as Partial<ApiErrorBody> | undefined;
    const status = err.response.status;
    const code = body?.code ?? `HTTP_${status}`;
    return {
      status,
      code,
      message: body?.message ?? defaultMessage(status),
      fieldErrors: body?.fieldErrors ?? {},
      notConfigured: code === 'INTEGRATION_NOT_CONFIGURED',
      offline: false,
    };
  }
  return {
    status: -1,
    code: 'UNKNOWN',
    message: err instanceof Error ? err.message : 'Une erreur inattendue est survenue.',
    fieldErrors: {},
    notConfigured: false,
    offline: false,
  };
}

function defaultMessage(status: number): string {
  if (status === 401) return 'Session expirée. Veuillez vous reconnecter.';
  if (status === 403) return "Vous n'avez pas les droits nécessaires.";
  if (status === 404) return 'Ressource introuvable.';
  if (status === 502 || status === 503) return 'Service momentanément indisponible.';
  if (status >= 500) return 'Erreur du serveur. Réessayez plus tard.';
  return 'Requête invalide.';
}
