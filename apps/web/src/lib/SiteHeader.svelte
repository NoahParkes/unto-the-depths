<script lang="ts">
  import { NAV_ITEMS, isCurrentNavItem } from '../router/navigation.ts'
  import { APP_NAME, routeToHash, type Route } from '../router/routes.ts'

  let { route, onskip }: { route: Route; onskip: (event: MouseEvent) => void } = $props()
</script>

<header>
  <a class="skip-link" href={routeToHash(route)} onclick={onskip}>Skip to main content</a>
  <a class="brand" href={routeToHash({ name: 'library' })}>{APP_NAME}</a>
  <nav aria-label="Main">
    <ul>
      {#each NAV_ITEMS as item (item.id)}
        <li>
          <a
            href={routeToHash(item.route)}
            aria-current={isCurrentNavItem(item, route) ? 'page' : undefined}
          >
            {item.label}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
</header>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3) var(--space-5);
    padding: var(--space-3) var(--space-5);
    background: var(--color-surface-raised);
    border-bottom: var(--border-width-strong) solid var(--color-border);
  }

  .brand {
    font-family: var(--font-display);
    font-size: var(--font-size-large);
    font-weight: bold;
    color: var(--color-text);
    text-decoration: none;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    list-style: none;
    margin: 0;
    padding: 0;
  }

  nav a {
    display: inline-flex;
    align-items: center;
    min-height: var(--target-min);
    padding: 0 var(--space-3);
    color: var(--color-text);
    text-underline-offset: 0.3em;
  }

  nav a[aria-current='page'] {
    font-weight: bold;
    border-bottom: 0.25rem solid var(--color-accent-text);
  }

  @media print {
    header {
      display: none;
    }
  }
</style>
