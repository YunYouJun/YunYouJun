import type { CompileDiagnostic, MarkdownProgramSource } from '@advjs/core/compiler'
import type { RuntimeProgram } from '@advjs/runtime'
import { compileMarkdownProgram } from '@advjs/core/compiler'

export function journeyTheatreSource(content: string): MarkdownProgramSource {
  return {
    id: 'journey-theatre',
    chapters: [{ id: 'theatre', content, sourcePath: 'theatre.adv.md' }],
    requiredPlugins: { journey: '1.0.0' },
    staticAnalysis: {
      variables: {
        routeChoice: '',
        form: 'traveller',
        pinChoice: 'cloud',
        hasXiaoyun: false,
        stars: 0,
        lastCue: '',
        revisited: false,
      },
    },
  }
}

// Build-time entry only. Browser chunks receive the compiled RuntimeProgram JSON,
// never @advjs/core/compiler or the Markdown parser dependency tree.
export async function compileJourneyTheatreDiagnostics(
  content: string,
): Promise<{ program?: RuntimeProgram, diagnostics: CompileDiagnostic[] }> {
  return compileMarkdownProgram(journeyTheatreSource(content))
}

export async function compileJourneyTheatre(content: string): Promise<RuntimeProgram> {
  const { program, diagnostics } = await compileJourneyTheatreDiagnostics(content)
  const errors = diagnostics.filter(item => item.severity === 'error')
  if (!program || errors.length > 0)
    throw new Error(errors.map(item => `${item.code}: ${item.message}`).join('\n') || 'Failed to compile theatre.adv.md')
  return program
}

export function journeyFullScriptSource(content: string): MarkdownProgramSource {
  return {
    id: 'journey-full-script',
    chapters: [{ id: 'journey', content, sourcePath: 'journey.adv.md' }],
    staticAnalysis: {
      variables: {
        form: 'traveller',
        routeChoice: '',
        seaFound: false,
        cooked: false,
        posted: false,
      },
    },
  }
}

export async function compileJourneyScriptDiagnostics(
  content: string,
): Promise<{ program?: RuntimeProgram, diagnostics: CompileDiagnostic[] }> {
  return compileMarkdownProgram(journeyFullScriptSource(content))
}
