// The list of themes, shown in Settings without loading them. A theme's own files are fetched when it's chosen.
// fonts is the family part of a Google Fonts address, only asked for by the theme that uses it.
window.THEME_LIST = [
  ['Software', [
    { id: 'apple', name: 'Glass', line: 'Apple-style, light and dark', fonts: 'Inter:wght@400..700', swatch: '<rect width="40" height="40" rx="10" fill="#0088FF"/><rect x="6" y="24" width="20" height="9" rx="4.500" fill="#fff" opacity=".9"/><circle cx="31" cy="28.500" r="4.500" fill="#fff" opacity=".9"/>' },
    { id: 'windows', name: 'Desktop', line: 'Draggable windows, taskbar, start menu', fonts: 'Open+Sans:wght@400..700', swatch: '<rect width="40" height="40" fill="#2F7FB8"/><rect y="24" width="40" height="16" fill="#1D4F63"/><rect x="7" y="7" width="26" height="18" rx="2" fill="#F3F3F3"/><path d="M7 9a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v2H7z" fill="#fff"/><rect y="34" width="40" height="6" fill="#EAF1F6"/>' },
  ]],
  ['Places', [
    { id: 'drivein', name: 'Drive-in', line: 'A big screen at dusk, seen from the car', fonts: 'Yellowtail&family=Barlow:wght@400;500;600;700', swatch: '<rect width="40" height="40" fill="#5E93A8"/><path d="M0 22h40v18H0z" fill="#F0A66B"/><path d="M0 30h40v10H0z" fill="#2C3A38"/><path d="M11 26v8M29 26v8" stroke="#1D2726" stroke-width="2"/><rect x="6" y="7" width="28" height="18" fill="#FFFDF6" stroke="#1D2726" stroke-width="1.500"/><path d="M12 40v-4l3-1 2-3h6l2 3 3 1v4z" fill="#C5281E"/>' },
    { id: 'videoshop', name: 'Video shop', line: 'Shelves, a bargain bin and your member card', fonts: 'Bowlby+One&family=Patrick+Hand', swatch: '<rect width="40" height="40" fill="#DADFE0"/><path d="M0 9h40M0 17h40M0 25h40" stroke="#B9C1C3"/><rect x="4" y="3" width="32" height="8" fill="#0C5A3C"/><rect x="5" y="15" width="8" height="13" fill="#E4412F"/><rect x="16" y="15" width="8" height="13" fill="#F4B400"/><rect x="27" y="15" width="8" height="13" fill="#1E3FAE"/><rect y="28" width="40" height="4" fill="#fff"/><rect y="32" width="40" height="8" fill="#43256B"/>' },
  ]],
];
