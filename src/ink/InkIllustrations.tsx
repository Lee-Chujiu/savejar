import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import type { ThemePalette } from '../theme/tokens';

interface InkArtProps {
  palette: ThemePalette;
  size?: number;
}

/** 主页页头的小插画：一只手绘玻璃攒钱罐，里面堆着几枚暖陶金币，罐口冒出一片小嫩芽 */
export function HeroJarArt({ palette, size = 104 }: InkArtProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {/* 底下晕开一块淡纸影 */}
      <Ellipse cx="62" cy="99" rx="34" ry="8" fill={palette.wash} />
      {/* 错位暖色块（套色感） */}
      <Path
        d="M36 44 C31 54 31 82 38 92 C45 99 77 99 84 92 C91 82 91 54 86 44 Z"
        fill={palette.soft}
        transform="translate(3, 3)"
      />
      {/* 罐子里已存的暖色水位与小硬币 */}
      <Path
        d="M37 68 C47 64 73 72 84 67 C86 78 85 88 80 93 C72 98 48 98 41 93 C36 88 35 78 37 68 Z"
        fill={palette.tape}
      />
      <Circle cx="52" cy="82" r="7.5" fill={palette.accent} />
      <Circle cx="68" cy="85" r="7" fill={palette.cta} />
      <Circle cx="60" cy="73" r="6.5" fill="#B88A44" />
      {/* 正在落下的小硬币 */}
      <Circle
        cx="61"
        cy="20"
        r="7"
        fill={palette.accent}
        transform="translate(1.5, 1.5)"
      />
      <Circle
        cx="60"
        cy="19"
        r="7"
        fill="none"
        stroke={palette.text}
        strokeWidth="2"
      />
      <Path
        d="M60 15 L60 23 M57.5 18.5 L62.5 18.5"
        stroke={palette.text}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* 小嫩芽（从罐口探出头） */}
      <Path
        d="M78 35 C83 25 94 23 96 29 C91 35 83 36 78 35 Z"
        fill={palette.sage}
      />
      <Path
        d="M76 38 C78 32 82 28 89 27"
        fill="none"
        stroke={palette.text}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* 玻璃罐手绘墨线外框 */}
      <Path
        d="M41 39 L79 39 C84 44 88 55 87 74 C86 89 81 95 61 96 C41 96 34 89 33 74 C32 55 36 44 41 39 Z"
        fill="none"
        stroke={palette.text}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 罐口木塞/瓶沿 */}
      <Rect
        x="40"
        y="31"
        width="40"
        height="8"
        rx="4"
        fill={palette.wash}
        stroke={palette.text}
        strokeWidth="2.2"
      />
      {/* 玻璃反光两笔 */}
      <Path
        d="M42 54 C40 62 40 70 42 76"
        fill="none"
        stroke={palette.text}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity={0.45}
      />
      <Circle cx="52" cy="81" r="7.5" fill="none" stroke={palette.text} strokeWidth="1.7" />
      <Circle cx="68" cy="84" r="7" fill="none" stroke={palette.text} strokeWidth="1.7" />
      {/* 几笔欢快的小星芒 */}
      <Path
        d="M22 36 L27 38 M24 33 L25 40 M96 52 L101 50"
        stroke={palette.accent}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 空状态手绘插画：一只安静摆在桌面上的空玻璃罐，旁边躺着一枚硬币 */
export function EmptyJarArt({ palette, size = 136 }: InkArtProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 120">
      <Ellipse cx="70" cy="98" rx="46" ry="9" fill={palette.wash} />
      <Path
        d="M48 36 L92 36 C98 44 100 58 98 76 C97 90 90 96 70 96 C50 96 43 90 42 76 C40 58 42 44 48 36 Z"
        fill={palette.soft}
        transform="translate(3, 3)"
      />
      <Path
        d="M48 36 L92 36 C98 44 100 58 98 76 C97 90 90 96 70 96 C50 96 43 90 42 76 C40 58 42 44 48 36 Z"
        fill="none"
        stroke={palette.text}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="46"
        y="27"
        width="48"
        height="9"
        rx="4"
        fill={palette.surface2}
        stroke={palette.text}
        strokeWidth="2.1"
      />
      {/* 躺在罐子旁边的一枚小硬币 */}
      <Circle cx="112" cy="91" r="8.5" fill={palette.accent} transform="translate(1.5,1.5)" />
      <Circle cx="111" cy="90" r="8.5" fill="none" stroke={palette.text} strokeWidth="2" />
      <Path d="M111 86 L111 94" stroke={palette.text} strokeWidth="1.6" strokeLinecap="round" />
      {/* 虚线飘落轨迹 */}
      <Path
        d="M70 12 L70 19 M70 48 C65 55 75 62 70 70"
        stroke={palette.pen}
        strokeWidth="1.7"
        strokeDasharray="3 4"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** 底部手绘小图标（比系统图标更契合纸墨质感） */
export function InkTabIcon({
  name,
  active,
  palette,
}: {
  name: 'jars' | 'ledger' | 'stats' | 'settings';
  active: boolean;
  palette: ThemePalette;
}) {
  const stroke = active ? palette.text : palette.text2;
  const fill = active ? palette.accent : 'none';

  if (name === 'jars') {
    return (
      <Svg width={26} height={26} viewBox="0 0 28 28">
        {active && (
          <Path
            d="M8 10 L20 10 C22 13 22 21 19 23 C16 24 12 24 9 23 C6 21 6 13 8 10 Z"
            fill={fill}
            opacity={0.32}
            transform="translate(1.5, 1.5)"
          />
        )}
        <Path
          d="M9 9 L19 9 C21.5 11.5 22 18 20.5 21.5 C19.5 23.5 17 24 14 24 C11 24 8.5 23.5 7.5 21.5 C6 18 6.5 11.5 9 9 Z"
          fill="none"
          stroke={stroke}
          strokeWidth={active ? 2 : 1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9 6.2 L19 6.2"
          stroke={stroke}
          strokeWidth={active ? 2.2 : 1.8}
          strokeLinecap="round"
        />
        <Circle cx="14" cy="17" r="2.2" fill={active ? palette.accent : 'none'} stroke={stroke} strokeWidth="1.5" />
      </Svg>
    );
  }

  if (name === 'ledger') {
    return (
      <Svg width={26} height={26} viewBox="0 0 28 28">
        {active && (
          <Rect
            x="7"
            y="5.5"
            width="15"
            height="18"
            rx="3"
            fill={fill}
            opacity={0.28}
            transform="translate(1.5, 1.5)"
          />
        )}
        <Path
          d="M7 5.5 C7 4.8 7.6 4.5 8.5 4.5 L19.5 4.5 C20.4 4.5 21 5 21 6 L21 22 C21 23 20.3 23.5 19.3 23.5 L8.5 23.5 C7.5 23.5 7 22.8 7 21.8 Z"
          fill="none"
          stroke={stroke}
          strokeWidth={active ? 2 : 1.7}
          strokeLinejoin="round"
        />
        <Path
          d="M10.5 10 L17.5 10 M10.5 14.2 L17.5 14.2 M10.5 18.4 L14.8 18.4"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (name === 'stats') {
    return (
      <Svg width={26} height={26} viewBox="0 0 28 28">
        {active && (
          <Rect
            x="17.5"
            y="8"
            width="4.5"
            height="14"
            rx="1.8"
            fill={fill}
            opacity={0.45}
            transform="translate(1, 1)"
          />
        )}
        <Path
          d="M6.5 22 L6.5 15.5 M12.8 22 L12.8 11.5 M19.2 22 L19.2 7.5"
          stroke={stroke}
          strokeWidth={active ? 2.5 : 2.1}
          strokeLinecap="round"
        />
        <Path
          d="M4.5 22.5 L23.5 22.5"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={26} height={26} viewBox="0 0 28 28">
      {active && (
        <Circle cx="15" cy="15" r="5" fill={fill} opacity={0.35} />
      )}
      <Circle
        cx="14"
        cy="14"
        r="3.4"
        fill="none"
        stroke={stroke}
        strokeWidth={active ? 2 : 1.7}
      />
      <Path
        d="M14 5.2 L14 7.6 M14 20.4 L14 22.8 M5.2 14 L7.6 14 M20.4 14 L22.8 14 M7.8 7.8 L9.5 9.5 M18.5 18.5 L20.2 20.2 M20.2 7.8 L18.5 9.5 M9.5 18.5 L7.8 20.2"
        stroke={stroke}
        strokeWidth={active ? 2 : 1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}
