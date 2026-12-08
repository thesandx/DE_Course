import { NextResponse } from 'next/server';

import { filesScript, getDockerLab } from '@/lib/course/labs';

/**
 * `GET /api/de-lab-files/<track>` — a shell script that writes every file of
 * a DE Docker lab into `~/de-labs/<track>`. The files are part of the course
 * content, so they are public like every other read, and the response is the
 * same for every caller.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ track: string }> },
): Promise<NextResponse> {
  const { track } = await params;
  const lab = getDockerLab(track);
  if (lab === undefined) {
    return NextResponse.json({ error: 'not_found', message: 'No such lab' }, { status: 404 });
  }
  return new NextResponse(filesScript(lab), {
    headers: {
      'content-type': 'text/x-shellscript; charset=utf-8',
      'content-disposition': `attachment; filename="delab-${lab.track}.sh"`,
      'cache-control': 'public, max-age=3600',
    },
  });
}
