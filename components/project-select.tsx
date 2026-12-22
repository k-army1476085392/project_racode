"use client"

import * as React from "react"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Project } from "@/lib/projects"

/** 필터에서 "모든 프로젝트"를 뜻하는 값. */
export const ALL_PROJECTS = "__all__"
/** "프로젝트 없음"(어느 프로젝트에도 묶이지 않음)을 뜻하는 값. */
export const NO_PROJECT = "__none__"

type ProjectSelectProps = {
  projects: Project[]
  value: string
  onValueChange: (value: string) => void
  /** true 면 맨 위에 "모든 프로젝트"를 넣습니다 (필터용). */
  includeAll?: boolean
  id?: string
  "aria-label"?: string
  className?: string
}

export function ProjectSelect({
  projects,
  value,
  onValueChange,
  includeAll = false,
  id,
  className,
  "aria-label": ariaLabel,
}: ProjectSelectProps) {
  const items = React.useMemo(
    () => [
      ...(includeAll ? [{ value: ALL_PROJECTS, label: "모든 프로젝트" }] : []),
      { value: NO_PROJECT, label: "프로젝트 없음" },
      ...projects.map((project) => ({ value: project.id, label: project.name })),
    ],
    [projects, includeAll]
  )

  // 고른 프로젝트가 지워졌으면 기본값으로 보여 줍니다.
  const fallback = includeAll ? ALL_PROJECTS : NO_PROJECT
  const current = items.some((item) => item.value === value) ? value : fallback

  return (
    <Select
      items={items}
      value={current}
      onValueChange={(next) => onValueChange(next ?? fallback)}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
