import { useRef, useEffect, useEffectEvent } from "react"
import {
  ForesightManager,
  type ForesightRegisterOptionsWithoutElement,
  type ForesightRegisterResult,
} from "js.foresight"

export default function useForesight<T extends HTMLElement = HTMLElement>(
  options: ForesightRegisterOptionsWithoutElement
) {
  const elementRef = useRef<T>(null)
  const registerResults = useRef<ForesightRegisterResult | null>(null)
  const { hitSlop, name, meta, reactivateAfter } = options
  const prefetch = useEffectEvent(() => options.callback())

  // Virtual rows can render many times while scrolling. Each visible link
  // needs only one registration, with a callback that sees its current props.
  useEffect(() => {
    const element = elementRef.current
    if (!element) return
    const manager = ForesightManager.instance
    registerResults.current = manager.register({
      element, hitSlop, name, meta, reactivateAfter,
      callback: () => prefetch(),
    })
    return () => {
      manager.unregister(element)
      registerResults.current = null
    }
  }, [hitSlop, name, meta, reactivateAfter])

  return { elementRef, registerResults }
}
