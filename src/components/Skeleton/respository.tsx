import React from 'react'

/* ============================================
   TYPES
============================================ */

interface SkeletonProps {
  className?: string
}

interface UpdatesSkeletonProps {
  isHome?: boolean
  count?: number
}

/* ============================================
   BASE SKELETON
============================================ */

function Skeleton({
  className = '',
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`
        animate-pulse
        rounded-md
        bg-slate-200
        dark:bg-slate-700
        ${className}
      `}
    />
  )
}

/* ============================================
   SECTION TITLE
============================================ */

function SkeletonTitle({
  width = 'w-64',
}: {
  width?: string
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-1 h-8 bg-primary rounded-full shrink-0" />

      <Skeleton className={`h-7 ${width} max-w-full`} />
    </div>
  )
}

/* ============================================
   DATE SIDEBAR
============================================ */

function SkeletonSidebar() {
  return (
    <aside
      className="
        md:sticky
        top-24
        h-fit
        mb-10
        md:mb-0
      "
    >
      <div className="mb-8">
        <SkeletonTitle width="w-44" />
      </div>

      <nav className="flex flex-col divide-y divide-slate-200 dark:divide-slate-700">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="py-4">
            <Skeleton
              className={`
                h-4
                ${
                  index % 2 === 0
                    ? 'w-28'
                    : 'w-24'
                }
              `}
            />
          </div>
        ))}
      </nav>
    </aside>
  )
}

/* ============================================
   DATE DIVIDER
============================================ */

function SkeletonDateDivider() {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />

      <Skeleton className="h-4 w-40 max-w-[50%]" />

      <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
    </div>
  )
}

/* ============================================
   COMMIT CARD
============================================ */

function SkeletonCommitCard({
  index = 0,
}: {
  index?: number
}) {
  return (
    <div
      className="
        bg-white
        dark:bg-slate-800
        p-5
        rounded-xl
        relative
        shadow-sm
        w-full
        flex
        gap-4
        border
        border-slate-100
        dark:border-slate-700
        min-h-[112px]
      "
    >
      {/* DATE */}

      <div className="min-w-[80px] flex flex-col items-center gap-2">
        <Skeleton className="h-7 w-9" />

        <Skeleton className="h-3 w-16" />
      </div>

      {/* MESSAGE */}

      <div className="min-w-0 flex-1 pr-10 sm:pr-16 space-y-3">
        <Skeleton
          className={`
            h-5
            ${
              index % 3 === 0
                ? 'w-3/4'
                : index % 3 === 1
                  ? 'w-full'
                  : 'w-2/3'
            }
          `}
        />

        <Skeleton className="h-3 w-4/5" />

        <Skeleton className="h-3 w-16 mt-3" />
      </div>

      {/* TIME */}

      <Skeleton className="absolute right-3 top-3 h-3 w-14" />
    </div>
  )
}

/* ============================================
   COMMITS LIST SKELETON
============================================ */

export function UpdatesListSkeleton({
  isHome = false,
  count = 5,
}: UpdatesSkeletonProps) {
  const safeCount = Math.max(1, Math.floor(count))

  return (
    <div
      role="status"
      aria-label="Cargando actualizaciones"
      aria-busy="true"
      className={
        !isHome
          ? 'md:grid md:grid-cols-[250px_minmax(0,1fr)] gap-10'
          : 'md:grid md:grid-cols-1 gap-10'
      }
    >
      {/* SIDEBAR */}

      {!isHome && <SkeletonSidebar />}

      {/* MAIN */}

      <main className="space-y-12 pb-8 min-w-0">
        <div className="mb-8">
          <SkeletonTitle width="w-72" />
        </div>

        <div className="space-y-8">
          {!isHome && <SkeletonDateDivider />}

          <div className="space-y-4">
            {Array.from({
              length: isHome
                ? Math.min(safeCount, 3)
                : safeCount,
            }).map((_, index) => (
              <SkeletonCommitCard
                key={index}
                index={index}
              />
            ))}
          </div>
        </div>

        {!isHome && (
          <div className="flex justify-center">
            <Skeleton className="h-11 w-36 rounded-lg" />
          </div>
        )}
      </main>

      <span className="sr-only">
        Cargando las actualizaciones del repositorio...
      </span>
    </div>
  )
}

/* ============================================
   DETAIL HEADER
============================================ */

function SkeletonDetailHeader() {
  return (
    <section className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="w-1 h-8 bg-primary rounded-full shrink-0" />

          <div className="space-y-3 w-full max-w-xl">
            <Skeleton className="h-8 w-4/5" />

            <Skeleton className="h-7 w-2/5" />
          </div>
        </div>

        <Skeleton className="h-4 w-44" />
      </div>

      {/* COMMIT METADATA */}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-4 w-16" />
        </div>

        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-32" />
        </div>

        <Skeleton className="h-4 w-28" />
      </div>

      {/* DESCRIPTION */}

      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </section>
  )
}

/* ============================================
   GLOBAL STATS
============================================ */

function SkeletonStats() {
  return (
    <section
      className="
        flex
        flex-wrap
        items-center
        gap-4
        px-6
        py-6
        rounded-xl
        bg-[#f0f8ff]
        dark:bg-slate-800
      "
    >
      <Skeleton className="h-5 w-28" />

      <span className="text-gray-400">/</span>

      <Skeleton className="h-5 w-32" />

      <span className="text-gray-400">/</span>

      <Skeleton className="h-5 w-40" />
    </section>
  )
}

/* ============================================
   DIFF LINES
============================================ */

function SkeletonDiffLines({
  count = 8,
}: {
  count?: number
}) {
  return (
    <div className="bg-[#0d1117] py-4 space-y-1 overflow-hidden">
      {Array.from({ length: count }).map((_, index) => {
        const widths = [
          'w-3/4',
          'w-1/2',
          'w-5/6',
          'w-2/3',
          'w-4/5',
          'w-1/3',
        ]

        const background =
          index % 5 === 0
            ? 'bg-blue-900/30'
            : index % 3 === 0
              ? 'bg-green-900/20'
              : index % 4 === 0
                ? 'bg-red-900/20'
                : ''

        return (
          <div
            key={index}
            className={`px-5 py-1 ${background}`}
          >
            <Skeleton
              className={`
                h-3
                ${widths[index % widths.length]}
                !bg-slate-600/40
              `}
            />
          </div>
        )
      })}
    </div>
  )
}

/* ============================================
   FILE CARD
============================================ */

function SkeletonFileCard({
  index = 0,
}: {
  index?: number
}) {
  return (
    <div
      className="
        border
        border-slate-200
        dark:border-slate-700
        rounded-xl
        overflow-hidden
        shadow-sm
      "
    >
      {/* FILE HEADER */}

      <div
        className="
          w-full
          flex
          flex-col
          md:flex-row
          md:items-center
          md:justify-between
          gap-4
          px-6
          py-5
          bg-white
          dark:bg-slate-800
        "
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="material-icons text-slate-400">
            description
          </span>

          <Skeleton
            className={
              index % 2 === 0
                ? 'h-5 w-48 max-w-full'
                : 'h-5 w-64 max-w-full'
            }
          />

          <Skeleton className="h-6 w-24 rounded-full" />
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Skeleton className="h-4 w-8" />

          <Skeleton className="h-4 w-8" />

          <span className="material-icons text-slate-400">
            expand_less
          </span>
        </div>
      </div>

      {/* DIFF */}

      <SkeletonDiffLines
        count={index === 0 ? 10 : 6}
      />

      {/* FILE FOOTER */}

      <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800">
        <Skeleton className="h-4 w-40" />
      </div>
    </div>
  )
}

/* ============================================
   COMMIT DETAIL SKELETON
============================================ */

export function CommitDetailSkeleton() {
  return (
    <main
      role="status"
      aria-label="Cargando detalle del commit"
      aria-busy="true"
      className="space-y-8 pb-12"
    >
      {/* BACK */}

      <div className="flex items-center gap-2">
        <span className="material-icons text-primary text-sm">
          arrow_back
        </span>

        <Skeleton className="h-4 w-16" />
      </div>

      {/* HEADER */}

      <SkeletonDetailHeader />

      {/* GLOBAL STATS */}

      <SkeletonStats />

      {/* FILES */}

      <section className="space-y-6">
        {Array.from({ length: 3 }).map((_, index) => (
          <SkeletonFileCard
            key={index}
            index={index}
          />
        ))}
      </section>

      <span className="sr-only">
        Cargando información y archivos modificados del commit...
      </span>
    </main>
  )
}

/* ============================================
   DEFAULT EXPORT
============================================ */

export default UpdatesListSkeleton