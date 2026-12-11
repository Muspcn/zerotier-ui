import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export interface ResponsiveState {
  isMobile: Readonly<Ref<boolean>>
}

export function useResponsive(breakpoint = 768): { isMobile: Ref<boolean> } {
  const isMobile = ref(false)
  let mediaQuery: MediaQueryList | null = null

  const update = (event: MediaQueryListEvent | MediaQueryList): void => {
    isMobile.value = event.matches
  }

  onMounted(() => {
    mediaQuery = window.matchMedia(`(max-width: ${breakpoint}px)`)
    isMobile.value = mediaQuery.matches
    mediaQuery.addEventListener('change', update)
  })

  onBeforeUnmount(() => {
    mediaQuery?.removeEventListener('change', update)
  })

  return { isMobile }
}
