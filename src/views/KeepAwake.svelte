<script lang="ts">
  // Keeps the screen on while cooking. The browser drops the lock when the page is hidden, so ask again on return.
  const canWake = 'wakeLock' in navigator
  let awake = $state(false)
  $effect(() => {
    if (!awake) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (stopped) lock.release()
      } catch {
        awake = false
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      lock?.release()
    }
  })
</script>

{#if canWake}
  <label class="row"><input id="awake" type="checkbox" bind:checked={awake} /> Keep screen on</label>
{/if}
