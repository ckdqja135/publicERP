// 일정(간트 차트) 최소 예제: 묶음별 작업 목록 + 타임라인 + 상세 편집.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import { useState } from 'react'
import './erp/ui-kit/ui-kit.css'
import './erp/templates/schedule/schedule.css'
import { createTask, nextTaskId, removeTask, updateTask } from './erp/templates/schedule/schedule'
import { SchedulePage } from './erp/templates/schedule/SchedulePage'
import type { ScheduleTask, TaskDraft } from './erp/templates/schedule/types'

// 내 시스템의 작업·공정을 ScheduleTask 모양으로 바꿔 넣는다. 날짜는 'YYYY-MM-DD', 종료일은 그날 포함.
const initialTasks: ScheduleTask[] = [
  { id: 'T-001', title: '요구사항 정리', group: '기획', assignee: '김하나', status: 'done', start: '2026-12-01', end: '2026-12-05', dependsOn: [] },
  { id: 'T-002', title: '화면 설계', group: '기획', assignee: '이두리', status: 'in_progress', start: '2026-12-07', end: '2026-12-16', dependsOn: ['T-001'] },
  { id: 'T-003', title: 'API 개발', group: '개발', assignee: '박세나', status: 'todo', start: '2026-12-17', end: '2026-12-31', dependsOn: ['T-002'] },
  { id: 'T-004', title: '서비스 오픈', group: '개발', status: 'todo', start: '2027-01-04', end: '2027-01-04', milestone: true, dependsOn: ['T-003'] },
]

export default function App() {
  const [tasks, setTasks] = useState(initialTasks)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // 실제 API를 쓴다면 아래 세 함수에서 서버에 저장하고, 응답으로 받은 작업으로 상태를 바꾼다.
  // 예외를 던지면 화면이 그 메시지를 오류로 보여주고, 끌어 옮긴 막대는 원래 자리로 돌아간다.
  function create(draft: TaskDraft) {
    const task = createTask(draft, { id: nextTaskId(tasks) })
    setTasks((prev) => [...prev, task])
    return task.id
  }
  function update(id: string, changes: Partial<TaskDraft>) {
    setTasks((prev) => prev.map((t) => (t.id === id ? updateTask(t, changes) : t)))
  }
  function remove(id: string) {
    setTasks((prev) => removeTask(prev, id))
  }

  return (
    <SchedulePage
      tasks={tasks}
      selectedTaskId={selectedId}
      onSelectTask={setSelectedId}
      onCreateTask={create}
      onUpdateTask={update}
      onDeleteTask={remove}
    />
  )
}
