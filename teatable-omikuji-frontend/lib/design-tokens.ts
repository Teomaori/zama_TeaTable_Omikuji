/**
 * Design Tokens for TeaTable Omikuji
 * 
 * Generated deterministically based on:
 * seed = sha256("TeaTable Omikuji" + "Sepolia" + "202511" + "TeaTableOmikuji.sol")
 * 
 * Design System: Modern Oriental
 * Color Scheme: Tea Brown + Bamboo Green + Rice Paper White
 */

export const designTokens = {
  // Color Palette
  colors: {
    // Primary: Warm Tea Brown
    primary: {
      50: '#FAF8F5',
      100: '#F5F1E8',
      200: '#E8DDD0',
      300: '#D4C4B0',
      400: '#BBA58E',
      500: '#8B7355', // Main tea color
      600: '#6E5C45',
      700: '#534537',
      800: '#3A302A',
      900: '#2A231F',
    },
    // Secondary: Bamboo Green
    secondary: {
      50: '#F2F5F3',
      100: '#E4EBE7',
      200: '#C9D7CF',
      300: '#A5BEB1',
      400: '#8BAA97',
      500: '#7C9885', // Main bamboo green
      600: '#637A6A',
      700: '#4A5C52',
      800: '#34423C',
      900: '#242E29',
    },
    // Accent: Vermillion Red (for signatures/highlights)
    accent: {
      50: '#FEF5F3',
      100: '#FDEAE6',
      200: '#FAD5CD',
      300: '#F5B3A5',
      400: '#ED8B76',
      500: '#C8553D', // Main vermillion
      600: '#A04431',
      700: '#7A3426',
      800: '#56241B',
      900: '#3A1813',
    },
    // Neutrals: Rice Paper White to Deep Brown
    neutral: {
      50: '#FDFCFA',
      100: '#F5F1E8', // Rice paper white
      200: '#E8E3D8',
      300: '#D4CFC4',
      400: '#A8A39A',
      500: '#7A7670',
      600: '#5A5652',
      700: '#3F3D3A',
      800: '#2A2826',
      900: '#1A1918',
    },
  },

  // Typography
  typography: {
    fontFamily: {
      serif: '"Noto Serif SC", Georgia, "Times New Roman", serif',
      sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      display: '"Noto Serif SC", Georgia, serif',
    },
    fontSize: {
      xs: '0.75rem',    // 12px
      sm: '0.875rem',   // 14px
      base: '1rem',     // 16px
      lg: '1.125rem',   // 18px
      xl: '1.25rem',    // 20px
      '2xl': '1.5rem',  // 24px
      '3xl': '1.875rem', // 30px
      '4xl': '2.25rem',  // 36px
      '5xl': '3rem',     // 48px
    },
    fontWeight: {
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.75,
      loose: 2,
    },
  },

  // Spacing (base unit: 0.25rem = 4px)
  spacing: {
    0: '0',
    1: '0.25rem',   // 4px
    2: '0.5rem',    // 8px
    3: '0.75rem',   // 12px
    4: '1rem',      // 16px
    5: '1.25rem',   // 20px
    6: '1.5rem',    // 24px
    8: '2rem',      // 32px
    10: '2.5rem',   // 40px
    12: '3rem',     // 48px
    16: '4rem',     // 64px
    20: '5rem',     // 80px
    24: '6rem',     // 96px
  },

  // Border Radius
  borderRadius: {
    none: '0',
    sm: '0.25rem',   // 4px
    md: '0.5rem',    // 8px
    lg: '0.75rem',   // 12px
    xl: '1rem',      // 16px
    '2xl': '1.5rem', // 24px
    full: '9999px',
  },

  // Shadows
  shadows: {
    none: 'none',
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 2px 8px rgba(0, 0, 0, 0.08)', // Card shadow
    lg: '0 4px 16px rgba(0, 0, 0, 0.12)',
    xl: '0 8px 24px rgba(0, 0, 0, 0.15)',
    inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
  },

  // Transitions
  transitions: {
    fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    normal: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
    slow: '500ms cubic-bezier(0.4, 0, 0.2, 1)',
  },

  // Breakpoints (responsive design)
  breakpoints: {
    mobile: '0px',
    tablet: '768px',
    desktop: '1024px',
  },

  // Density Modes
  density: {
    compact: {
      spacingScale: 0.75,
      fontSizeScale: 0.9,
    },
    comfortable: {
      spacingScale: 1,
      fontSizeScale: 1,
    },
  },
};

// Dark Mode Colors
export const darkModeColors = {
  primary: {
    50: '#2A231F',
    100: '#3A302A',
    200: '#534537',
    300: '#6E5C45',
    400: '#8B7355',
    500: '#BBA58E', // Inverted for dark mode
    600: '#D4C4B0',
    700: '#E8DDD0',
    800: '#F5F1E8',
    900: '#FAF8F5',
  },
  secondary: {
    50: '#242E29',
    100: '#34423C',
    200: '#4A5C52', // Moonlight green for dark mode
    300: '#637A6A',
    400: '#7C9885',
    500: '#8BAA97',
    600: '#A5BEB1',
    700: '#C9D7CF',
    800: '#E4EBE7',
    900: '#F2F5F3',
  },
  accent: {
    50: '#3A1813',
    100: '#56241B',
    200: '#7A3426',
    300: '#A04431',
    400: '#C8553D',
    500: '#ED8B76',
    600: '#F5B3A5',
    700: '#FAD5CD',
    800: '#FDEAE6',
    900: '#FEF5F3',
  },
  neutral: {
    50: '#1A1918',
    100: '#2A2826',
    200: '#3F3D3A',
    300: '#5A5652',
    400: '#7A7670',
    500: '#A8A39A',
    600: '#D4CFC4',
    700: '#E8E3D8',
    800: '#F5F1E8',
    900: '#FDFCFA',
  },
  background: '#1A1918',
  surface: '#2A2826',
  text: '#F5F1E8',
};

// Animation Keyframes (for tea water flow, stick shake, card flip)
export const animations = {
  teaFlow: {
    keyframes: {
      '0%, 100%': { backgroundPosition: '0% 50%' },
      '50%': { backgroundPosition: '100% 50%' },
    },
    duration: '3s',
    timingFunction: 'ease-in-out',
    iterationCount: 'infinite',
  },
  stickShake: {
    keyframes: {
      '0%, 100%': { transform: 'rotate(0deg)' },
      '25%': { transform: 'rotate(-5deg)' },
      '75%': { transform: 'rotate(5deg)' },
    },
    duration: '0.5s',
    timingFunction: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
  cardFlip: {
    keyframes: {
      '0%': { transform: 'perspective(1000px) rotateY(0deg)', opacity: 0 },
      '50%': { transform: 'perspective(1000px) rotateY(90deg)', opacity: 0.5 },
      '100%': { transform: 'perspective(1000px) rotateY(0deg)', opacity: 1 },
    },
    duration: '0.6s',
    timingFunction: 'ease-in-out',
  },
  fadeIn: {
    keyframes: {
      '0%': { opacity: 0, transform: 'translateY(10px)' },
      '100%': { opacity: 1, transform: 'translateY(0)' },
    },
    duration: '0.3s',
    timingFunction: 'ease-out',
  },
};

// Accessibility: WCAG AA compliant contrast ratios
export const a11y = {
  minContrastRatio: 4.5, // For normal text
  minContrastRatioLarge: 3, // For large text (18px+ or 14px+ bold)
};

// Export theme object for easier consumption
export const theme = {
  ...designTokens,
  darkMode: darkModeColors,
  animations,
  a11y,
};

export default theme;


