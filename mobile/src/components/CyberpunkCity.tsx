import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop, Circle, Rect } from 'react-native-svg';
import { cyberpunkPalette } from '../theme';

interface Props {
  width?: number;
  height?: number;
}

/**
 * Illustration vectorielle d'une ville cyberpunk avec gratte-ciels et effets néon
 * Style futuriste violet/rose
 */
export function CyberpunkCity({ width = 300, height = 200 }: Props) {
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} viewBox="0 0 300 200">
        <Defs>
          {/* Dégradé violet principal */}
          <SvgLinearGradient id="purpleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={cyberpunkPalette.neonPurple} stopOpacity="0.8" />
            <Stop offset="100%" stopColor={cyberpunkPalette.deepPurple} stopOpacity="0.3" />
          </SvgLinearGradient>
          
          {/* Dégradé rose */}
          <SvgLinearGradient id="pinkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={cyberpunkPalette.neonPink} stopOpacity="0.9" />
            <Stop offset="100%" stopColor={cyberpunkPalette.magenta} stopOpacity="0.4" />
          </SvgLinearGradient>
        </Defs>

        {/* Arrière-plan sombre */}
        <Rect x="0" y="0" width="300" height="200" fill={cyberpunkPalette.deepPurple} opacity="0.3" />

        {/* Gratte-ciel arrière-plan (gauche) */}
        <Rect x="20" y="80" width="40" height="120" fill="url(#purpleGrad)" opacity="0.6" />
        <Rect x="25" y="85" width="6" height="8" fill={cyberpunkPalette.neonPink} opacity="0.8" />
        <Rect x="40" y="90" width="6" height="6" fill={cyberpunkPalette.neonPink} opacity="0.7" />
        <Rect x="25" y="110" width="6" height="8" fill={cyberpunkPalette.neonPurple} opacity="0.6" />

        {/* Tour centrale (haute) */}
        <Rect x="130" y="40" width="45" height="160" fill="url(#pinkGrad)" opacity="0.8" />
        <Rect x="137" y="50" width="8" height="10" fill={cyberpunkPalette.electricBlue} opacity="0.9" />
        <Rect x="155" y="55" width="8" height="8" fill={cyberpunkPalette.neonPink} opacity="0.9" />
        <Rect x="137" y="80" width="8" height="12" fill={cyberpunkPalette.neonPurple} opacity="0.7" />
        <Rect x="155" y="90" width="8" height="10" fill={cyberpunkPalette.electricBlue} opacity="0.8" />
        
        {/* Antenne néon en haut */}
        <Circle cx="152" cy="35" r="4" fill={cyberpunkPalette.neonPink} opacity="0.9" />
        <Circle cx="152" cy="35" r="7" fill="none" stroke={cyberpunkPalette.neonPink} strokeWidth="1" opacity="0.4" />

        {/* Gratte-ciel droite */}
        <Rect x="230" y="90" width="50" height="110" fill="url(#purpleGrad)" opacity="0.7" />
        <Rect x="238" y="100" width="7" height="9" fill={cyberpunkPalette.neonPurple} opacity="0.8" />
        <Rect x="255" y="105" width="7" height="7" fill={cyberpunkPalette.neonPink} opacity="0.7" />
        <Rect x="238" y="130" width="7" height="10" fill={cyberpunkPalette.electricBlue} opacity="0.6" />

        {/* Bâtiment moyen gauche */}
        <Rect x="80" y="110" width="35" height="90" fill="url(#purpleGrad)" opacity="0.65" />
        <Rect x="87" y="120" width="6" height="7" fill={cyberpunkPalette.neonPink} opacity="0.7" />
        <Rect x="100" y="125" width="6" height="6" fill={cyberpunkPalette.neonPurple} opacity="0.6" />

        {/* Bâtiment avant droite */}
        <Rect x="190" y="120" width="30" height="80" fill="url(#pinkGrad)" opacity="0.75" />
        <Rect x="197" y="130" width="5" height="7" fill={cyberpunkPalette.electricBlue} opacity="0.8" />
        <Rect x="210" y="135" width="5" height="6" fill={cyberpunkPalette.neonPink} opacity="0.8" />

        {/* Lignes d'énergie néon (effet de connexion) */}
        <Path
          d="M 60 140 Q 100 120, 140 130"
          stroke={cyberpunkPalette.neonPurple}
          strokeWidth="2"
          fill="none"
          opacity="0.3"
        />
        <Path
          d="M 175 150 Q 200 140, 230 150"
          stroke={cyberpunkPalette.neonPink}
          strokeWidth="2"
          fill="none"
          opacity="0.3"
        />

        {/* Points lumineux (étoiles/lumières de ville) */}
        <Circle cx="40" cy="30" r="2" fill={cyberpunkPalette.electricBlue} opacity="0.6" />
        <Circle cx="90" cy="45" r="1.5" fill={cyberpunkPalette.neonPink} opacity="0.5" />
        <Circle cx="200" cy="35" r="2" fill={cyberpunkPalette.neonPurple} opacity="0.6" />
        <Circle cx="260" cy="50" r="1.5" fill={cyberpunkPalette.electricBlue} opacity="0.5" />
      </Svg>
    </View>
  );
}
