/**
 * Small builders that every Docker lab shares, so the folder, the Compose
 * project and the cleanup proof read the same in all of them.
 */

/** The folder on the learner's machine that holds the lab's files. */
export function labFolder(track: string): string {
  return `~/de-labs/${track}`;
}

/** The Compose project name. Every container, volume and network of the lab carries it. */
export function composeProject(track: string): string {
  return `delab-${track}`;
}

/**
 * The commands that prove a lab left nothing behind: no container, volume,
 * network or locally built image of its Compose project.
 */
export function verifyNothingLeft(track: string): string {
  const label = `label=com.docker.compose.project=${composeProject(track)}`;
  return [
    `docker ps -a --filter ${label} --format '{{.Names}}' | grep . || echo "No containers left"`,
    `docker volume ls --filter ${label} -q | grep . || echo "No volumes left"`,
    `docker network ls --filter ${label} -q | grep . || echo "No networks left"`,
    `docker images --filter reference='${composeProject(track)}*' -q | grep . || echo "No lab images left"`,
  ].join('\n');
}
