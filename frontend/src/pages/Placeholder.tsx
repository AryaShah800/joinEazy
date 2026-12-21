import { Construction } from 'lucide-react'
import { PageHeader } from '@/components/layout/AppShell'
import { EmptyState, Panel } from '@/components/ui/misc'

export function Placeholder({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Panel>
        <EmptyState icon={<Construction />} title="Coming next">
          This page is being built.
        </EmptyState>
      </Panel>
    </>
  )
}
