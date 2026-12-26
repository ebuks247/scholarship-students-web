import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AREA_GROUPS, access, type Role, type RoleInput } from '../../../shared/access.ts'
import type { Account } from '../../../shared/applications.ts'
import type { Values } from '../../../shared/forms.ts'
import { ApiError, api } from '../../lib/api.ts'
import { usePage } from '../../ui.tsx'
import { Field } from './parts.tsx'
import { Can } from './Team.tsx'

type Note = { ok: boolean; text: string }

export function Roles() {
  usePage('Roles')
  const [roles, setRoles] = useState<Role[]>()
  const [people, setPeople] = useState<Account[]>([])
  const [open, setOpen] = useState<number | 'new'>()
  const [note, setNote] = useState<Note>()
  const load = useCallback(() => Promise.all([api.roles(), api.accounts()]).then(([r, a]) => { setRoles(r); setPeople(a) }, (err: Error) => setNote({ ok: false, text: err.message })), [])
  useEffect(() => void load(), [load])
  const show = (id: typeof open) => { setOpen(open === id ? undefined : id); setNote(undefined) }
  const done = async (text: string) => { setOpen(undefined); setNote({ ok: true, text }); await load() }

  return (
    <>
      <div className="title-row">
        <h1>Roles</h1>
        <button type="button" className="button small" aria-expanded={open === 'new'} onClick={() => show('new')}>Add a role</button>
      </div>
      <p className="soft admin-intro">A role says what a person can see and what they can do. Give each person a role under Staff accounts. A change here works at once for everyone who has the role.</p>
      <p role="status" className={note?.ok ? 'saved' : 'error'}>{note?.text}</p>
      {open === 'new' && <Editor onDone={done} onCancel={() => show('new')} />}
      <ul className="roles">
        <li className="sheet"><div className="role-head"><h2>Admin</h2><Holders people={people.filter((a) => a.roleId === 0)} /></div><Can /></li>
        {roles?.map((r) => {
          const holders = people.filter((a) => a.roleId === r.id)
          return (
            <li key={r.id} className="sheet">
              <div className="role-head"><h2>{r.name}</h2><Holders people={holders} /><button type="button" className="link" aria-expanded={open === r.id} onClick={() => show(r.id)}>{open === r.id ? 'Close' : 'Change'}<span className="sr"> {r.name}</span></button></div>
              {open === r.id ? <Editor role={r} held={holders.length > 0} onDone={done} onCancel={() => show(r.id)} /> : <Can role={r} />}
            </li>
          )
        })}
      </ul>
    </>
  )
}

const Holders = ({ people }: { people: Account[] }) => <p className="soft">{people.length ? people.map((a) => a.name).join(', ') : 'Nobody has this role yet'}</p>

function Editor({ role, held = false, onDone, onCancel }: { role?: Role; held?: boolean; onDone: (text: string) => Promise<void>; onCancel: () => void }) {
  const [draft, setDraft] = useState<RoleInput>(role ?? { name: '', access: access() })
  const [errors, setErrors] = useState<Values>({})
  const [problem, setProblem] = useState('')
  const [sure, setSure] = useState(false)
  const id = role?.id ?? 'new'

  const change = (part: Partial<RoleInput>) => { setDraft({ ...draft, ...part }); setErrors({}); setProblem('') }
  async function run(work: () => Promise<void>, text: string) {
    setErrors({})
    setProblem('')
    try {
      await work()
      await onDone(text)
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      setProblem((err as Error).message)
    }
  }
  const save = (e: FormEvent) => { e.preventDefault(); void run(() => api.saveRole(draft, role?.id), `Saved the role ${draft.name.trim()}.`) }

  return (
    <form className={role ? 'role-form' : 'role-form sheet'} onSubmit={save} noValidate>
      {!role && <h2>New role</h2>}
      <Field id={`role-${id}`} label="Name of the role" placeholder="For example Exhibition staff" maxLength={40} value={draft.name} error={errors.name} onChange={(name) => change({ name })} />
      {AREA_GROUPS.map((g) => (
        <div className="levels" key={g.name}>
          <h3>{g.name}</h3>
          <p className="soft">{g.hint}</p>
          {g.areas.map((a) => (
            <fieldset key={a.id}>
              <legend>{a.name}</legend>
              <div className={g.levels.length > 3 ? 'pills four' : 'pills'}>
                {g.levels.map((level, n) => (
                  <label key={level}><input type="radio" name={`${id}-${a.id}`} checked={draft.access[a.id] === n} onChange={() => change({ access: { ...draft.access, [a.id]: n } })} /><span>{level}</span></label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      ))}
      {errors.access && <p className="error" role="alert">{errors.access}</p>}
      <div className="role-actions">
        <button className="button blue">Save role</button>
        <button type="button" className="button pale" onClick={onCancel}>Cancel</button>
        {problem && <p className="error" role="alert">{problem}</p>}
      </div>
      {role && (held ? <p className="soft role-kept">To delete this role, first give everyone who has it another one.</p> : sure ? (
        <div className="sure" role="alert">
          <p>Delete the role {role.name}?</p>
          <button type="button" className="button small danger" onClick={() => void run(() => api.removeRole(role.id), `Deleted the role ${role.name}.`)}>Delete role</button>
          <button type="button" className="button small pale" onClick={() => setSure(false)}>Keep it</button>
        </div>
      ) : <button type="button" className="link delete" onClick={() => setSure(true)}>Delete this role</button>)}
    </form>
  )
}
