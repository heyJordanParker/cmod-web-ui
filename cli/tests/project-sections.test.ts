import { describe, expect, test } from 'bun:test'
import { dropped, projectSections } from '../src/shared/project-sections.js'

const order = ['a/web', 'a/cli', 'b/site', 'b/docs', 'c/x', 'none']
const saved = [{ id: 'work', name: 'Work', projects: ['b/docs', 'a/web'] }]

describe('the Agents sidebar\'s project sections', () => {
  test('list each section\'s projects in the one project order, and every other project under Projects', () => {
    expect(projectSections(saved, order)).toEqual([
      { id: 'work', name: 'Work', projects: ['a/web', 'b/docs'] },
      { id: 'projects', name: 'Projects', projects: ['a/cli', 'b/site', 'c/x', 'none'] },
    ])
  })

  test('drop a project that no machine runs any more out of its section', () => {
    expect(projectSections([{ id: 'work', name: 'Work', projects: ['gone/x'] }], order)[0]?.projects).toEqual([])
  })

  test('a project dropped on another joins its section, and the whole order goes to anyhost with it before that one, as Herdr sends it', () => {
    const { sections, move } = dropped(saved, order, 'c/x', { before: 'b/docs' })
    expect(projectSections(sections, order)[0]?.projects).toContain('c/x')
    expect(move).toEqual({ projects: ['a/web', 'a/cli', 'b/site', 'c/x', 'b/docs'], before: null })
  })

  test('a project dropped on a section heading joins it and moves after its last project', () => {
    const { sections, move } = dropped(saved, order, 'a/cli', { section: 'work' })
    expect(sections[0]?.projects).toContain('a/cli')
    expect(move).toEqual({ projects: ['a/web', 'b/site', 'b/docs', 'a/cli', 'c/x'], before: null })
  })

  test('a project dropped on an empty section joins it and keeps its place in the order', () => {
    const { sections, move } = dropped([...saved, { id: 'home', name: 'Home', projects: [] }], order, 'c/x', { section: 'home' })
    expect(sections[1]?.projects).toEqual(['c/x'])
    expect(move).toBeNull()
  })

  test('a project dropped on the Projects heading leaves every section', () => {
    const { sections, move } = dropped(saved, order, 'a/web', { section: 'projects' })
    expect(sections[0]?.projects).toEqual(['b/docs'])
    expect(move).toEqual({ projects: ['a/cli', 'b/site', 'b/docs', 'c/x', 'a/web'], before: null })
  })
})
