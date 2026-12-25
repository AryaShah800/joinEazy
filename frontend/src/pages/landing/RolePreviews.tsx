import professorPhone from '@/assets/landing/professor-phone.webp'
import professor from '@/assets/landing/professor.webp'
import studentPhone from '@/assets/landing/student-phone.webp'
import student from '@/assets/landing/student.webp'

const roles = [
  {
    heading: 'Students',
    description: 'Join a course, form a group and check what’s due next.',
    desktop: student,
    height: 1000,
    phone: studentPhone,
    phoneHeight: 1090,
    alt: 'Course list showing group membership and how many assignments have been submitted in each course.',
  },
  {
    heading: 'Professors',
    description: 'Set assignments and see which students and groups still need to submit.',
    desktop: professor,
    height: 1024,
    phone: professorPhone,
    phoneHeight: 742,
    alt: 'Course overview breaking down submissions by status, including overdue work and uploads awaiting confirmation.',
  },
]

export function RolePreviews() {
  return (
    <div className="bg-page">
      {roles.map((role) => (
        <section key={role.heading} className="landing-width role-preview">
          <div>
            <h2>{role.heading}</h2>
            <p>{role.description}</p>
          </div>
          <picture>
            <source media="(width < 44rem)" srcSet={role.phone} width={718} height={role.phoneHeight} />
            <img src={role.desktop} alt={role.alt} width={1888} height={role.height} loading="lazy" className="w-full" />
          </picture>
        </section>
      ))}
    </div>
  )
}
