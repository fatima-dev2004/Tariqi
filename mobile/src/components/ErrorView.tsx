import React from 'react';
import { EmptyState } from './EmptyState';
import type { AppError } from '../utils/errors';

/** Message d'erreur travaillé : distingue réseau, intégration non configurée et erreur serveur. */
export function ErrorView({ error, onRetry }: { error: AppError; onRetry?: () => void }) {
  if (error.notConfigured) {
    return <EmptyState icon="construct-outline" tone="info" title="Service non configuré" message={error.message} />;
  }
  if (error.offline) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        tone="error"
        title="Connexion impossible"
        message={error.message}
        actionLabel={onRetry ? 'Réessayer' : undefined}
        onAction={onRetry}
      />
    );
  }
  return (
    <EmptyState
      icon="alert-circle-outline"
      tone="error"
      title="Une erreur est survenue"
      message={error.message}
      actionLabel={onRetry ? 'Réessayer' : undefined}
      onAction={onRetry}
    />
  );
}
