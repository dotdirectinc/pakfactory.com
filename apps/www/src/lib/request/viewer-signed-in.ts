import 'server-only';
import {readSignedInAccessToken} from '@/lib/auth/shared-session';

/** Is the visitor signed in? Website session or the shared workspace cookie (ADR-030). A failure means no. */
export async function isViewerSignedIn(): Promise<boolean> {
    try {
        return Boolean(await readSignedInAccessToken());
    } catch {
        return false;
    }
}
