function Student() {
  return (
    <>
      <path fill="#15213e" d="M22 37C15 28 17 20 22 17l-5-2q9-1 14-7l1 4Q44 2 55 8l-3 3q14 0 8 24l-3 6H23Z" />
      <path fill="#4b46d9" d="M5 80q2-14 15-17-4-10 13-10h14q18 0 13 10 13 3 15 17Z" />
      <path fill="#3935b9" d="m22 59 18 6 18-6-18 15Z" />
      <path fill="#f3a76b" d="M32 46v14l8 6 8-6V46Z" />
      <path fill="#b45309" d="M32 51v3q7 7 16 3v-7Z" />
      <path fill="#f3a76b" d="M24 33q-8-5-5 4 1 4 6 4 5 14 15 14t15-14q5 0 6-4 3-9-5-4l-2-12q-11 6-20 2l2-3-10 5Z" />
      <path stroke="#15213e" strokeWidth="2" strokeLinecap="round" d="M29 31q2-2 6-1m10 0q4-1 6 1m-18 5v1m14-1v1m-11 8q4 4 8 0" fill="none" />
      <path stroke="white" strokeWidth="1.6" strokeLinecap="round" d="M33 70v7m14-7v7" />
      <path fill="#15213e" d="m17 64 6-2 4 18h-7Zm46 0-6-2-4 18h7Z" />
    </>
  )
}

function Professor() {
  return (
    <>
      <circle cx="47" cy="12" r="11" fill="#15213e" />
      <path fill="#15213e" d="M17 41C11 26 21 11 38 11s26 10 23 29l-5 13-16 6-18-6Z" />
      <path fill="#126886" d="M4 80q1-16 18-20l18-5 18 5q17 4 18 20Z" />
      <path fill="white" d="m30 56 10-3 10 3-10 24Z" />
      <path fill="#c77948" d="M32 46v12l8 6 8-6V46Z" />
      <path fill="#de9055" d="M23 35q-6-4-4 3l5 5q7 13 16 13t16-13l5-5q2-7-4-3l-2-6q-9-1-13-10-6 9-17 10Z" />
      <g fill="none" stroke="#15213e" strokeWidth="2" strokeLinecap="round">
        <circle cx="32" cy="36" r="6" />
        <circle cx="48" cy="36" r="6" />
        <path d="M38 35h4m-18-1 2 1m28 0 2-1m-24 2v.5m16-.5v.5M37 47q3 2 6 0" />
      </g>
      <path fill="#91ddef" d="m31 55-8 5 4 3-3 3 15 14Zm18 0 8 5-4 3 3 3-15 14Z" />
      <circle cx="22" cy="44" r="2.5" fill="white" />
      <circle cx="58" cy="44" r="2.5" fill="white" />
    </>
  )
}

export function Portrait({ role }: { role: 'student' | 'professor' }) {
  const student = role === 'student'
  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden
      className={`hidden size-11 shrink-0 overflow-hidden min-[380px]:block lg:size-16 xl:size-[72px] ${student ? 'rounded-full bg-[#adcaff]' : 'rounded-t-full rounded-b-lg bg-[#f3a76b]'}`}
    >
      {student ? <Student /> : <Professor />}
    </svg>
  )
}
