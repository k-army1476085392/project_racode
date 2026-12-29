"use client"

import * as React from "react"

import { NO_PROJECT, ProjectSelect } from "@/components/project-select"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useBackToClose } from "@/hooks/use-back-to-close"
import {
  normalizeUrl,
  urlHost,
  type LinkInput,
  type LinkItem,
} from "@/lib/notes"
import type { Project } from "@/lib/projects"

type LinkFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 수정할 참고 자료. 없으면 새로 만듭니다. */
  link: LinkItem | null
  projects: Project[]
  /** 새로 만들 때 미리 골라 둘 프로젝트. */
  defaultProjectId: string | null
  onSubmit: (input: LinkInput) => Promise<boolean>
}

export function LinkFormDialog({
  open,
  onOpenChange,
  link,
  projects,
  defaultProjectId,
  onSubmit,
}: LinkFormDialogProps) {
  useBackToClose(open, () => onOpenChange(false))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{link ? "참고 자료 수정" : "참고 자료 추가"}</DialogTitle>
          <DialogDescription>
            다시 찾아볼 문서, 강의, 도구의 주소를 모아 둡니다.
          </DialogDescription>
        </DialogHeader>
        <LinkForm
          link={link}
          projects={projects}
          defaultProjectId={defaultProjectId}
          onSubmit={onSubmit}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function LinkForm({
  link,
  projects,
  defaultProjectId,
  onSubmit,
  onDone,
}: Omit<LinkFormDialogProps, "open" | "onOpenChange"> & { onDone: () => void }) {
  const [url, setUrl] = React.useState(link?.url ?? "")
  const [title, setTitle] = React.useState(link?.title ?? "")
  const [projectId, setProjectId] = React.useState(
    (link ? link.project_id : defaultProjectId) ?? NO_PROJECT
  )
  const [memo, setMemo] = React.useState(link?.memo ?? "")
  const [urlInvalid, setUrlInvalid] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = normalizeUrl(url)
    if (!normalized) {
      setUrlInvalid(true)
      return
    }
    setSaving(true)
    const ok = await onSubmit({
      url: normalized,
      title: title.trim() || urlHost(normalized),
      project_id: projectId === NO_PROJECT ? null : projectId,
      memo: memo.trim(),
    })
    setSaving(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <FieldGroup>
        <Field data-invalid={urlInvalid || undefined}>
          <FieldLabel htmlFor="link-url">주소 (URL)</FieldLabel>
          <Input
            id="link-url"
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setUrlInvalid(false)
            }}
            placeholder="https://"
            aria-invalid={urlInvalid || undefined}
            autoFocus
          />
          {urlInvalid && (
            <FieldDescription>
              http 또는 https 로 시작하는 웹 주소를 입력해 주세요.
            </FieldDescription>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="link-title">제목</FieldLabel>
          <Input
            id="link-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="비워 두면 사이트 이름을 씁니다"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="link-project">프로젝트</FieldLabel>
          <ProjectSelect
            id="link-project"
            projects={projects}
            value={projectId}
            onValueChange={setProjectId}
            className="w-full"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="link-memo">메모</FieldLabel>
          <Textarea
            id="link-memo"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="왜 저장했는지, 어디를 보면 되는지"
            rows={3}
            className="max-h-40"
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          취소
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {link ? "저장" : "추가"}
        </Button>
      </DialogFooter>
    </form>
  )
}
