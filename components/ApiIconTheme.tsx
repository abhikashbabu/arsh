export function ApiIconTheme() {
  return <>
    <style>{`
      img.api-icon-image{filter:url("#arsh-api-icon-color")}
      .api-icon-glyph{color:#072a58!important}
    `}</style>
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute", overflow: "hidden" }}>
      <defs>
        <filter id="arsh-api-icon-color" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 0.0274509804 0 0 0 0 0.1647058824 0 0 0 0 0.3450980392 0 0 0 1 0" />
        </filter>
      </defs>
    </svg>
  </>;
}
