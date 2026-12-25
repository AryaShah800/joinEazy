// Flat inks mixed from the sidebar navy and the two CS301 blues.
const navy = '#142344'
const blue = '#2859ae'
const stone = 'color-mix(in srgb, #2859ae 48%, #142344)'
const trim = 'color-mix(in srgb, #adcaff 42%, #2859ae)'
const night = '#0f172a'
const lit = '#f3a76b'

function ClockTower() {
  return (
    <g>
      <path stroke={trim} strokeWidth="2" d="M0 36V2" />
      <path fill={lit} d="M1 4q9-4 19 0t21 0l-6 8 6 7q-11 4-21 0T1 19Z" />
      <path fill={blue} d="M-34 68Q-33 46-9 39L0 29 9 39Q33 46 34 68Z" />
      <path fill={stone} d="M0 29 9 39Q33 46 34 68H13Q12 46 0 39Z" />
      <path fill="none" stroke={trim} strokeWidth="2" d="M-34 68Q-33 46-9 39M-15 68Q-13 44 0 39" />
      <path fill={blue} d="M-43 69H43V158H-43Z" />
      <path fill={stone} d="M-36 69H36V158H-36Z" />
      <path stroke={night} strokeWidth="5" d="M-46 72H46" />
      <path stroke={trim} strokeWidth="3" d="M-48 68H48M-39 77V140M39 77V140" />
      <circle cy="105" r="26" fill={navy} stroke={trim} strokeWidth="2" />
      <circle cy="105" r="21" fill="#ffedd5" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M0 86v3" stroke={stone} strokeWidth="1.5" transform={`rotate(${i * 30} 0 105)`} />
      ))}
      <path fill="none" stroke={navy} strokeWidth="3" strokeLinecap="round" d="m-9 99 9 6 12-8" />
      <circle cy="105" r="2.5" fill={lit} />
    </g>
  )
}

function Entrance() {
  return (
    <g>
      <path fill={stone} d="M-94 166H94V234H-94Z" />
      {[-64, -32, 0, 32, 64].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path fill={x === 0 ? lit : night} d="M-13 232V197a13 13 0 0 1 26 0v35Z" />
          <path stroke={navy} strokeWidth="2" d="M0 184v48m-13-35h26" />
        </g>
      ))}
      {[-80, -48, -16, 16, 48, 80].map((x) => (
        <path key={x} fill={trim} transform={`translate(${x} 0)`} d="M-7 177H7v4H4v45h3v5H-7v-5h3v-45h-3Z" />
      ))}
      <path fill={blue} stroke={trim} strokeWidth="3" d="M-105 168 0 132l105 36Z" />
      <path fill={navy} d="M-75 163 0 138l75 25Z" />
      <path stroke="white" strokeWidth="3" strokeLinecap="round" fill="none" d="M-6 146H2v9a5 5 0 0 1-10 0" />
      <circle cx="7" cy="159" r="2.5" fill={lit} />
      <path stroke={trim} strokeWidth="3" d="M-99 174H99M-92 232H92M-98 237H98M-104 242H104" />
    </g>
  )
}

export function Campus() {
  return (
    <div aria-hidden className="pointer-events-none relative min-h-16 flex-1 overflow-hidden">
      {/* Size the tower to the space left by the form. The wings continue beyond the viewBox on short screens. */}
      <svg viewBox="-720 0 1440 248" className="absolute bottom-0 left-1/2 h-full max-h-[clamp(13rem,34vw,26rem)] w-auto max-w-none -translate-x-1/2 overflow-visible">
        <defs>
          <pattern id="campus-windows" width="144" height="60" patternUnits="userSpaceOnUse" y="118">
            <rect width="144" height="60" fill={stone} />
            {[8, 32, 56, 80, 104, 128].map((x) => (
              <path key={x} fill={x === 32 || x === 104 ? lit : navy} d={`M${x} 10h10v23h-10Zm0 30h10v19h-10Z`} />
            ))}
            <path stroke={stone} strokeWidth="2" d="M0 17H144M0 47H144" />
          </pattern>
          <pattern id="campus-arcade" width="32" height="64" y="180" patternUnits="userSpaceOnUse">
            <rect width="32" height="64" fill={blue} />
            <path fill={navy} d="M4 64V25a12 12 0 0 1 24 0v39Z" />
            <path stroke={trim} strokeWidth="2" d="M2 24V61M0 23H6" />
          </pattern>
          <g id="campus-wing">
            <path fill={stone} d="M40 155 53 131H330l18 24Z" />
            <path fill="url(#campus-windows)" d="M40 153H330V233H40Z" />
            <path fill="url(#campus-arcade)" d="M64 181H320V231H64Z" />
            <path stroke={trim} strokeWidth="3" d="M42 153H330M55 181H335" />
            <path fill={blue} d="M282 231V128h103v103Z" />
            <path fill={stone} d="M292 132h83v99h-83Z" />
            <path fill={blue} d="m274 128 24-24h71l24 24Z" />
            <path stroke={trim} strokeWidth="3" d="M274 128H393M282 174H385" />
            {[302, 328, 354].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <path fill={x === 328 ? lit : navy} d="M0 165V146a6 6 0 0 1 12 0v19Z" />
                <path fill={night} d="M-3 231V195a9 9 0 0 1 18 0v36Z" />
                <path stroke={stone} strokeWidth="2" d="M0 148h12M6 140v25" />
              </g>
            ))}
          </g>
          <g id="campus-cypress">
            <path fill={night} d="M-2 0v-15Q-39-23 0-128 39-23 2-15V0Z" />
            <path fill={stone} d="M0-128Q-35-28-3-18-16-36 0-128" />
          </g>
          <g id="campus-lamp">
            <path stroke={night} strokeWidth="3" d="M0 0v-44" />
            <path fill={night} d="m-7-44 7-6 7 6-3 13h-8Z" />
            <path fill="#ffedd5" d="M-4-42H4L2-34h-4Z" />
          </g>
        </defs>
        <circle cx="-218" cy="71" r="20" fill="#ffedd5" />
        <path stroke={trim} strokeWidth="1.5" d="M-290 79h60m-17 6h51m328-2h74m-47-6h76" />
        <path fill="none" stroke="#adcaff" strokeWidth="2" d="M102 56q6-1 11 5 3-7 10-8m8-10q4 0 8 4 2-5 8-6" />
        <path fill="url(#campus-windows)" d="M-4000 235V156H-684V115h132v29h104v35H449v-51h172v27H4000v80Z" />
        <path fill="url(#campus-arcade)" d="M-4000 189H4000v46H-4000Z" />
        <path stroke={trim} strokeWidth="3" d="M-4000 189H4000" />
        <use href="#campus-wing" />
        <use href="#campus-wing" transform="scale(-1 1)" />
        <ClockTower />
        <path fill={night} d="M-4000 230H4000v18H-4000Z" />
        <Entrance />
        {[-752, -670, -515, -473, -399, -262, -153, 139, 251, 400, 445, 590, 630, 781].map((x, i) => (
          <use key={x} href="#campus-cypress" transform={`translate(${x} 235) scale(${[1, 0.7, 1.17, 0.86][i % 4]})`} />
        ))}
        {[-571, -318, -116, 116, 318, 521].map((x) => (
          <use key={x} href="#campus-lamp" x={x} y="232" />
        ))}
      </svg>
    </div>
  )
}
