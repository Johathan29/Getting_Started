import { useEffect, useMemo, useState } from 'react'
import Layout from '@theme/Layout'
import { useLocation, useHistory } from '@docusaurus/router'
import { motion } from 'framer-motion'
import DocBreadcrumbs from '@theme/DocBreadcrumbs'
import ApiList from '../../components/UpdatesSection/ApiList'
import respositorioImg from '../../assets/img/images.jpeg'
import { fetchGitHubRespository } from '../../utils/github'
import UpdatesListSkeleton from '../../components/Skeleton/respository'

const PAGE_SIZE = 5
const GITHUB_API = 'https://api.github.com'

/* ============================================
   TYPES
============================================ */

interface GitHubCommit {
  sha: string
  html_url?: string

  commit: {
    message: string

    author: {
      name?: string
      date: string
    }
  }

  author?: {
    login?: string
    avatar_url?: string
  }

  description?: string
}

interface GitHubFile {
  sha: string
  filename: string

  status:
    | 'added'
    | 'modified'
    | 'removed'
    | 'renamed'
    | 'copied'
    | 'changed'
    | 'unchanged'

  additions: number
  deletions: number
  changes: number

  patch?: string
  previous_filename?: string
  blob_url?: string
}

interface GitHubCommitDetail extends GitHubCommit {
  stats: {
    total: number
    additions: number
    deletions: number
  }

  files: GitHubFile[]
}

/* ============================================
   HELPERS
============================================ */

function getRepositoryInfo(repository: string) {
  const clean = repository
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.git$/i, '')

  const parts = clean.split('/')

  if (parts.length === 2 && parts.every(Boolean)) {
    return {
      owner: parts[0],
      repo: parts[1],
    }
  }

  return {
    owner: 'Johathan29',
    repo: clean,
  }
}

function formatDate(dateString?: string) {
  if (!dateString) return ''

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('es-DO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatShortDate(dateString?: string) {
  if (!dateString) return ''

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getDayKey(dateString?: string) {
  if (!dateString) return ''

  return dateString.slice(0, 10)
}

function daysAgo(dateString?: string) {
  if (!dateString) return ''

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  const diff = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) /
        (1000 * 60 * 60 * 24),
    ),
  )

  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Hace 1 día'
  if (diff < 7) return `Hace ${diff} días`

  if (diff < 30) {
    const weeks = Math.floor(diff / 7)
    return `Hace ${weeks} sem`
  }

  const months = Math.floor(diff / 30)

  if (months < 12) {
    return `Hace ${months} mes${months > 1 ? 'es' : ''}`
  }

  const years = Math.floor(diff / 365)

  return `Hace ${years} año${years > 1 ? 's' : ''}`
}

function groupByDay(commits: GitHubCommit[]) {
  return commits.reduce<Record<string, GitHubCommit[]>>(
    (acc, commit) => {
      const day = getDayKey(commit.commit.author.date)

      if (!day) return acc

      if (!acc[day]) {
        acc[day] = []
      }

      acc[day].push(commit)

      return acc
    },
    {},
  )
}

/* ============================================
   SEARCH NORMALIZATION
============================================ */

/**
 * Normaliza un texto para realizar búsquedas
 * sin distinguir:
 *
 * - Mayúsculas y minúsculas
 * - Acentos
 * - Espacios
 *
 * Ejemplos:
 *
 * "Configuración" -> "configuracion"
 * "Mi Archivo.tsx" -> "miarchivo.tsx"
 * "PÁGINA PRINCIPAL" -> "paginaprincipal"
 */

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .toLowerCase()
}

/* ============================================
   GITHUB API
============================================ */

async function fetchCommitDetail(
  repository: string,
  sha: string,
  signal?: AbortSignal,
): Promise<GitHubCommitDetail> {
  const { owner, repo } = getRepositoryInfo(repository)

  if (!owner || !repo) {
    throw new Error('Repositorio inválido')
  }

  const url =
    `${GITHUB_API}/repos/` +
    `${encodeURIComponent(owner)}/` +
    `${encodeURIComponent(repo)}/commits/` +
    encodeURIComponent(sha)

  const response = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  })

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('No se encontró el commit o repositorio.')
    }

    if (response.status === 403) {
      throw new Error(
        'GitHub rechazó la solicitud. Es posible que se haya alcanzado el límite de consultas.',
      )
    }

    throw new Error(
      `Error al consultar GitHub (${response.status})`,
    )
  }

  return response.json()
}

/* ============================================
   DIFF VIEWER
============================================ */

function DiffViewer({ patch }: { patch?: string }) {
  if (!patch) {
    return (
      <div className="px-6 py-8 text-center text-slate-400">
        No hay diferencias de texto disponibles para este archivo.
        Puede tratarse de un archivo binario o de un cambio sin patch.
      </div>
    )
  }

  const lines = patch.split('\n')

  return (
    <div className="overflow-x-auto bg-[#0d1117]">
      <pre className="text-[12px] md:text-[13px] leading-6 font-mono min-w-max m-0 bg-black">
        {lines.map((line, index) => {
          let className = 'text-slate-300'
          let background = ''

          if (line.startsWith('@@')) {
            className = 'text-blue-300'
            background = 'bg-blue-900/30'
          } else if (line.startsWith('+')) {
            className = 'text-green-300'
            background = 'bg-green-900/30'
          } else if (line.startsWith('-')) {
            className = 'text-red-300'
            background = 'bg-red-900/30'
          }

          return (
            <div
              key={index}
              className={`
                px-5
                whitespace-pre
                ${className}
                ${background}
              `}
            >
              {line || ' '}
            </div>
          )
        })}
      </pre>
    </div>
  )
}

/* ============================================
   FILE STATUS
============================================ */

function FileStatus({ status }: { status: string }) {
  const styles: Record<string, string> = {
    added: 'bg-green-100 text-green-700',
    modified: 'bg-blue-100 text-blue-700',
    removed: 'bg-red-100 text-red-700',
    renamed: 'bg-purple-100 text-purple-700',
  }

  const labels: Record<string, string> = {
    added: 'Añadido',
    modified: 'Modificado',
    removed: 'Eliminado',
    renamed: 'Renombrado',
    copied: 'Copiado',
    changed: 'Cambiado',
    unchanged: 'Sin cambios',
  }

  return (
    <span
      className={`
        px-3 py-1
        rounded-full
        text-xs
        font-semibold
        ${styles[status] || 'bg-slate-100 text-slate-600'}
      `}
    >
      {labels[status] || status}
    </span>
  )
}

/* ============================================
   COMMIT DETAIL
============================================ */

function CommitDetail({
  detail,
  loading,
  error,
  onBack,
}: {
  detail: GitHubCommitDetail | null
  loading: boolean
  error: string | null
  onBack: () => void
}) {
  const [expandedFiles, setExpandedFiles] = useState<
    Record<string, boolean>
  >({})

  /* ============================================
     SEARCH STATE
  ============================================ */

  const [searchTitle, setSearchTitle] = useState('')

  useEffect(() => {
    setExpandedFiles({})
    setSearchTitle('')
  }, [detail?.sha])

  function toggleFile(filename: string) {
    setExpandedFiles(prev => ({
      ...prev,
      [filename]: !(prev[filename] ?? true),
    }))
  }

  /* ============================================
     FILTER FILES
  ============================================ */

  const filteredFiles = useMemo(() => {
    if (!detail?.files) return []

    const normalizedSearch = normalizeSearchText(searchTitle)

    if (!normalizedSearch) {
      return detail.files
    }

    return detail.files.filter(file => {
      const normalizedFilename = normalizeSearchText(
        file.filename,
      )

      const normalizedPreviousFilename = normalizeSearchText(
        file.previous_filename || '',
      )

      return (
        normalizedFilename.includes(normalizedSearch) ||
        normalizedPreviousFilename.includes(normalizedSearch)
      )
    })
  }, [detail?.files, searchTitle])

  return (
    <main className="space-y-8 pb-12">
      {/* BACK */}

      <button
        type="button"
        onClick={onBack}
        className="
          group
          text-primary
          font-semibold
          flex
          items-center
          gap-2
          curso-pointer
        "
      >
        <span className="material-icons text-sm transition-transform group-hover:-translate-x-1">
          arrow_back_ios
        </span>

        <span className="group-hover:underline">
          Volver
        </span>
      </button>

      {loading && (
        <div className="py-20 text-center text-slate-500">
          <UpdatesListSkeleton />
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          className="p-6 rounded-xl bg-red-50 text-red-600"
        >
          {error}
        </div>
      )}

      {!loading && !error && detail && (
        <>
          {/* HEADER */}

          <section className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <h2 className="text-2xl md:text-[2.5rem] font-bold text-secondary dark:text-white flex items-center gap-3">
                <span className="w-1 h-8 bg-primary rounded-full shrink-0" />

                {detail.commit.message.split('\n')[0]}
              </h2>

              <span className="text-sm font-bold text-slate-500">
                {formatDate(detail.commit.author.date)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <span>
                  Commit:
                  <strong className="ml-2 font-mono">
                    {detail.sha.slice(0, 7)}
                  </strong>
                </span>

                <span>
                  Autor:
                  <strong className="ml-2">
                    {detail.commit.author.name || 'Desconocido'}
                  </strong>
                </span>

                {detail.html_url && (
                  <a
                    href={detail.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary font-semibold group relative"
                  >
                    <span className="group-hover:underline">
                      Ver en GitHub
                    </span>

                    <span className="translate-[17px, -30px] absolute -right-4 transition duration-300 translate-x-0">
                      ↗
                    </span>
                  </a>
                )}
              </div>

              {/* SEARCH INPUT */}

              <div className="flex items-center ralative">
                <input
                  type="search"
                  name="search-title"
                  id="search-title"
                  className="!rounded-xl !border-2 !border-gray-100 !pr-[2.5rem]"
                  placeholder="Search for Title"
                  value={searchTitle}
                  onChange={e => setSearchTitle(e.target.value)}
                  aria-label="Buscar archivo por nombre o ruta"
                />

                <button
                  type="button"
                  className="rounded-full !p-[7px] !bg-[var(--ifm-color-primary-darker)] !hover:bg-[#004cba] h-[48px] w-[48px] !text-white absolute right-4"
                  onClick={() => {
                    document.getElementById('search-title')?.focus()
                  }}
                  aria-label="Buscar archivos"
                >
                  <span className="material-symbols-outlined">
                    search
                  </span>
                </button>
              </div>
            </div>

            {detail.commit.message.includes('\n') && (
              <p className="text-slate-500 whitespace-pre-wrap">
                {detail.commit.message
                  .split('\n')
                  .slice(1)
                  .join('\n')
                  .trim()}
              </p>
            )}
          </section>

          {/* GLOBAL STATS */}

          <section
            className="
              flex
              flex-wrap
              items-center
              gap-4
              px-6
              py-6
              rounded-xl
              section-add-delete
            "
          >
            <span className="text-green-600 font-semibold">
              Añadidos {detail.stats?.additions ?? 0}
            </span>

            <span className="text-gray-400">/</span>

            <span className="text-red-500 font-semibold">
              Eliminados {detail.stats?.deletions ?? 0}
            </span>

            <span className="text-gray-400">/</span>

            <span className="text-slate-600 dark:text-slate-300 font-semibold">
              {detail.files?.length ?? 0} archivos modificados
            </span>
          </section>

          {/* FILES */}

          <section className="space-y-6">
            {/* SEARCH RESULTS */}

            {normalizeSearchText(searchTitle) && (
              <div
                className="text-sm text-slate-500 dark:text-slate-300"
                aria-live="polite"
              >
                {filteredFiles.length}{' '}
                {filteredFiles.length === 1
                  ? 'archivo encontrado'
                  : 'archivos encontrados'}
              </div>
            )}

            {/* FILTERED FILES */}

            {filteredFiles.map(file => {
              const expanded =
                expandedFiles[file.filename] ?? true

              return (
                <div
                  key={file.filename}
                  className="
                    border
                    border-slate-200
                    dark:border-slate-700
                    rounded-xl
                    overflow-auto
                    max-h-[50rem]
                    shadow-sm
                  "
                >
                  {/* FILE HEADER */}

                  <button
                    type="button"
                    onClick={() => toggleFile(file.filename)}
                    aria-expanded={expanded}
                    className="
                      w-full
                      flex
                      flex-col
                      md:flex-row
                      md:items-center
                      md:justify-between
                      gap-4
                      !px-6
                      !py-5
                      bg-white
                      dark:bg-slate-800
                      text-left
                      hover:bg-slate-50
                      dark:hover:bg-slate-700
                      transition-colors
                    "
                  >
                    <div className="flex flex-wrap items-center gap-3 min-w-0">
                      <span className="material-icons text-slate-400">
                        description
                      </span>

                      <span className="font-semibold text-title dark:text-black break-all">
                        {file.filename}
                      </span>

                      <FileStatus status={file.status} />
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-green-500 text-sm font-semibold">
                        +{file.additions}
                      </span>

                      <span className="text-red-500 text-sm font-semibold">
                        -{file.deletions}
                      </span>

                      <span
                        className={
                          expanded
                            ? 'material-icons text-slate-400 transition duration-300 rotate-0'
                            : 'material-icons text-slate-400 transition duration-300 rotate-180'
                        }
                      >
                        expand_less
                      </span>
                    </div>
                  </button>

                  {/* FILE CONTENT */}

                  {expanded && (
                    <>
                      {file.previous_filename && (
                        <div className="px-6 py-3 bg-slate-100 dark:bg-slate-700 text-sm text-slate-500 dark:text-slate-300">
                          Nombre anterior: {file.previous_filename}
                        </div>
                      )}

                      <DiffViewer patch={file.patch} />

                      {file.blob_url && (
                        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800">
                          <a
                            href={file.blob_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-sm font-semibold hover:underline"
                          >
                            Ver archivo en GitHub ↗
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )
            })}

            {/* EMPTY RESULTS */}

            {filteredFiles.length === 0 && (
              <div className="text-center py-10 text-slate-500">
                {normalizeSearchText(searchTitle) ? (
                  <>
                    No se encontraron archivos que coincidan con{' '}
                    <strong>"{searchTitle}"</strong>
                  </>
                ) : (
                  'No se encontraron archivos modificados.'
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}

/* ============================================
   MAIN PAGE
============================================ */

export default function UpdatesPage() {
  const location = useLocation()
  const history = useHistory()

  const searchParams = new URLSearchParams(location.search)

  const currentRepository =
    searchParams.get('nombre')?.trim() || ''

  const selectedCommit =
    searchParams.get('commit') || null

  const isHome =
    location.pathname === '/' ||
    location.pathname === '/index'

  const [commits, setCommits] = useState<GitHubCommit[]>([])
  const [loadingCommits, setLoadingCommits] = useState(false)
  const [commitsError, setCommitsError] = useState<string | null>(null)

  const [commitDetail, setCommitDetail] =
    useState<GitHubCommitDetail | null>(null)

  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [activeDay, setActiveDay] = useState<string | null>(null)

  /* ============================================
     LOAD COMMITS
  ============================================ */

  useEffect(() => {
    let cancelled = false

    setPage(1)
    setCommits([])
    setCommitsError(null)

    if (!currentRepository) {
      setLoadingCommits(false)
      return
    }

    async function loadCommits() {
      setLoadingCommits(true)

      try {
        const data = await fetchGitHubRespository(
          currentRepository,
        )

        if (cancelled) return

        setCommits(Array.isArray(data) ? data : [])
      } catch (error) {
        if (cancelled) return

        console.error('Error cargando commits:', error)

        setCommitsError(
          error instanceof Error
            ? error.message
            : 'No se pudieron cargar los commits.',
        )
      } finally {
        if (!cancelled) {
          setLoadingCommits(false)
        }
      }
    }

    loadCommits()

    return () => {
      cancelled = true
    }
  }, [currentRepository])

  /* ============================================
     LOAD COMMIT DETAIL
  ============================================ */

  useEffect(() => {
    if (!currentRepository || !selectedCommit) {
      setCommitDetail(null)
      setDetailError(null)
      setLoadingDetail(false)
      return
    }

    const controller = new AbortController()

    setCommitDetail(null)
    setDetailError(null)
    setLoadingDetail(true)

    async function loadDetail() {
      try {
        const data = await fetchCommitDetail(
          currentRepository,
          selectedCommit!,
          controller.signal,
        )

        if (!controller.signal.aborted) {
          setCommitDetail(data)
        }
      } catch (error) {
        if (controller.signal.aborted) return

        console.error('Error cargando detalle:', error)

        setDetailError(
          error instanceof Error
            ? error.message
            : 'No se pudo cargar el detalle.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDetail(false)
        }
      }
    }

    loadDetail()

    return () => controller.abort()
  }, [currentRepository, selectedCommit])

  /* ============================================
     PAGINATION
  ============================================ */

  const visibleCommits = useMemo(() => {
    const source = isHome
      ? commits.slice(0, 3)
      : commits

    return source.slice(0, page * PAGE_SIZE)
  }, [commits, page, isHome])

  const hasMore = useMemo(() => {
    const total = isHome
      ? Math.min(commits.length, 3)
      : commits.length

    return visibleCommits.length < total
  }, [commits, visibleCommits, isHome])

  /* ============================================
     GROUP BY DAY
  ============================================ */

  const groupedUpdates = useMemo(
    () => groupByDay(visibleCommits),
    [visibleCommits],
  )

  const days = useMemo(
    () => Object.keys(groupedUpdates).sort().reverse(),
    [groupedUpdates],
  )

  /* ============================================
     NAVIGATION
  ============================================ */

  function change(sha: string) {
    const params = new URLSearchParams()

    params.set('nombre', currentRepository)
    params.set('commit', sha)

    history.push(
      `${location.pathname}?${params.toString()}`,
    )

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function changeBack() {
    const params = new URLSearchParams()

    params.set('nombre', currentRepository)

    history.push(
      `${location.pathname}?${params.toString()}`,
    )
  }

  /* ============================================
     SCROLL TO DAY
  ============================================ */

  function scrollToDay(day: string) {
    const element = document.getElementById(
      `day-${day}`,
    )

    if (!element) return

    const offset = 150

    const y =
      element.getBoundingClientRect().top +
      window.scrollY -
      offset

    window.scrollTo({
      top: y,
      behavior: 'smooth',
    })

    element.focus({ preventScroll: true })
  }

  /* ============================================
     INTERSECTION OBSERVER
  ============================================ */

  useEffect(() => {
    if (selectedCommit) return

    const sections =
      document.querySelectorAll<HTMLElement>(
        'section[id^="day-"]',
      )

    if (!sections.length) return

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveDay(
              entry.target.id.replace('day-', ''),
            )
          }
        })
      },
      {
        rootMargin: '-40% 0px -55% 0px',
        threshold: 0,
      },
    )

    sections.forEach(section => {
      observer.observe(section)
    })

    return () => observer.disconnect()
  }, [days, selectedCommit])

  /* ============================================
     RENDER
  ============================================ */

  return (
    <Layout
      title={
        currentRepository
          ? `Actualizaciones ${currentRepository}`
          : 'Repositorios'
      }
    >
      {/* REPOSITORY SELECTOR */}

      {!currentRepository && (
        <section className="margin-vert--lg">
          <div className="container mx-auto px-6 py-7">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 min-h-[45rem]">
              <ApiList />

              <div className="relative">
                <img
                  src={respositorioImg}
                  alt="Repositorio"
                  className="rounded-xl w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* REPOSITORY CONTENT */}

      {currentRepository && (
        <div className="relative container mx-auto px-6 py-7">
          {/* DETAIL */}

          {selectedCommit ? (
            <CommitDetail
              detail={commitDetail}
              loading={loadingDetail}
              error={detailError}
              onBack={changeBack}
            />
          ) : (
            <div
              className={
                !isHome
                  ? 'md:grid md:grid-cols-[250px_minmax(0,1fr)] gap-10'
                  : 'md:grid md:grid-cols-1 gap-10'
              }
            >
              {/* SIDEBAR */}

              {!isHome && (
                <aside className="md:sticky top-24 h-fit mb-10 md:mb-0">
                  <h2 className="text-lg font-bold text-secondary dark:text-white mb-8 flex items-center gap-3">
                    <span className="w-1 h-8 bg-primary rounded-full" />

                    Fechas de Versiones
                  </h2>

                  <nav className="flex flex-col divide-y divide-slate-200 dark:divide-slate-700">
                    {days.map(day => {
                      const isActive = activeDay === day

                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => scrollToDay(day)}
                          className={`
                            block
                            w-full
                            text-left
                            py-3
                            transition-colors
                            ${
                              isActive
                                ? 'text-red-500 font-semibold'
                                : 'text-slate-500 hover:text-primary'
                            }
                          `}
                        >
                          {formatShortDate(`${day}T12:00:00`)}
                        </button>
                      )
                    })}
                  </nav>
                </aside>
              )}

              {/* COMMITS */}

              <main className="space-y-12 pb-8 min-w-0">
                <h2 className="text-2xl font-bold text-secondary dark:text-white mb-8 flex items-center gap-3">
                  <span className="w-1 h-8 bg-primary rounded-full" />

                  Últimas Actualizaciones de {currentRepository}
                </h2>

                {loadingCommits && (
                  <div className="py-16 text-center text-slate-500">
                    <UpdatesListSkeleton />
                  </div>
                )}

                {commitsError && (
                  <div
                    role="alert"
                    className="p-6 rounded-xl bg-red-50 text-red-600"
                  >
                    {commitsError}
                  </div>
                )}

                {!loadingCommits &&
                  !commitsError &&
                  commits.length === 0 && (
                    <div className="py-16 text-center text-slate-500">
                      No se encontraron actualizaciones.
                    </div>
                  )}

                {days.map(day => (
                  <section
                    key={day}
                    id={`day-${day}`}
                    tabIndex={-1}
                    className="scroll-mt-36"
                  >
                    {!isHome && (
                      <div className="flex items-center gap-4 mb-6">
                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />

                        <h3 className="text-sm font-bold uppercase text-slate-500 text-center">
                          {formatDate(`${day}T12:00:00`)}
                        </h3>

                        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                      </div>
                    )}

                    <div className="space-y-4">
                      {groupedUpdates[day].map(
                        (update, index) => {
                          const date = new Date(
                            update.commit.author.date,
                          )

                          return (
                            <motion.div
                              key={update.sha}
                              initial={{
                                opacity: 0,
                                y: 24,
                              }}
                              whileInView={{
                                opacity: 1,
                                y: 0,
                              }}
                              viewport={{
                                once: true,
                                margin: '-80px',
                              }}
                              transition={{
                                duration: 0.45,
                                ease: 'easeOut',
                                delay: index * 0.05,
                              }}
                            >
                              <motion.div
                                whileHover={{
                                  y: -4,
                                  scale: 1.015,
                                }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 300,
                                  damping: 22,
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    change(update.sha)
                                  }
                                  className="
                                    bg-white
                                    dark:bg-slate-800
                                    p-5
                                    rounded-xl
                                    relative
                                    group
                                    shadow-sm
                                    hover:shadow-lg
                                    w-full
                                    flex
                                    gap-4
                                    transition-shadow
                                    border
                                    border-transparent
                                    hover:border-slate-200
                                    dark:hover:border-slate-700
                                    text-left
                                  "
                                >
                                  {/* DATE */}

                                  <div className="min-w-[80px] text-center">
                                    <div className="text-primary font-bold text-xl leading-none">
                                      {date.getDate()}
                                    </div>

                                    <span className="block text-[10px] uppercase font-bold text-slate-400 mt-1">
                                      {date.toLocaleDateString(
                                        'es-DO',
                                        {
                                          month: 'short',
                                          year: 'numeric',
                                        },
                                      )}
                                    </span>
                                  </div>

                                  {/* MESSAGE */}

                                  <div className="min-w-0 flex-1 pr-16">
                                    <h4 className="font-bold text-secondary dark:text-white group-hover:text-primary transition-colors break-words">
                                      {update.commit.message.split('\n')[0]}
                                    </h4>

                                    {update.description && (
                                      <p className="text-sm text-secondary-description font-semibold mt-1">
                                        {update.description}
                                      </p>
                                    )}

                                    <span className="block text-xs text-slate-400 mt-3 font-mono">
                                      {update.sha.slice(0, 7)}
                                    </span>
                                  </div>

                                  {/* TIME */}

                                  <span className="absolute right-3 top-3 text-[10px] font-bold text-slate-400">
                                    {daysAgo(
                                      update.commit.author.date,
                                    )}
                                  </span>
                                </button>
                              </motion.div>
                            </motion.div>
                          )
                        },
                      )}
                    </div>
                  </section>
                ))}

                {/* LOAD MORE */}

                {hasMore && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setPage(prev => prev + 1)
                      }
                      className="
                        px-6
                        py-3
                        rounded-lg
                        bg-primary
                        text-white
                        font-semibold
                        hover:opacity-90
                        transition-opacity
                      "
                    >
                      Cargar más
                    </button>
                  </div>
                )}
              </main>
            </div>
          )}
        </div>
      )}
    </Layout>
  )
}