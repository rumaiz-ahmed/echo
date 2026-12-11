/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { getThread, safely } from "../../../server/handlers";

export const onRequestGet: PagesFunction<Env, "id"> = (ctx) => safely(() => getThread(ctx, ctx.params.id), ctx.env);
