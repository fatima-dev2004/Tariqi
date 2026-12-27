
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from './Card';
import { SeverityBadge } from './SeverityBadge';
import { fonts, spacing, typography, useTheme } from '../theme';
import { formatDistance, formatRelative } from '../utils/format';
import type { IconName } from '../utils/labels';
import type { Severity } from '../types';

interface Props {
  icon: IconName;
  color: string;
  title: string;
  location?: string | null;
  createdAt: string;
  severity?: Severity;
  distanceMeters?: number | null;
  unread?: boolean;
  footer?: React.ReactNode;
  onPress?: () => void;
}

/** Carte d'incident / d'alerte : type, localisation, heure, gravité. */
export function IncidentCard({
  icon,
  color,
  title,
  location,
  createdAt,
  severity,
  distanceMeters,
  unread,
  footer,
  onPress,
}: Props) {
  const c = useTheme();

  return (
    <Card
      onPress={onPress}
      style={{ marginBottom: spacing.md, padding: 14 }}
      accessibilityLabel={`${title}, ${location ?? ''}`}
    >
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: `${color}22` }]}>
          <Ionicons name={icon} size={22} color={color} />
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, { color: c.text }]}
              numberOfLines={1}
            >
              {title}
            </Text>

            {unread ? (
              <View
                style={[styles.unread, { backgroundColor: c.primary }]}
                accessibilityLabel="Non lu"
              />
            ) : null}
          </View>

          <Text
            style={[typography.small, { color: c.textSecondary }]}
            numberOfLines={1}
          >
            {[
              location,
              formatRelative(createdAt),
              distanceMeters != null
                ? formatDistance(distanceMeters)
                : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>

          {severity ? (
            <View style={{ marginTop: 6 }}>
              <SeverityBadge severity={severity} />
            </View>
          ) : null}
        </View>

        {onPress ? (
          <Ionicons
            name="chevron-forward"
            size={18}
            color={c.textSecondary}
          />
        ) : null}
      </View>

      {footer}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    flexShrink: 1,
  },
  unread: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
});
