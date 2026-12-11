/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Outlet, createRootRoute } from "@tanstack/react-router";
import { ToastHost } from "@/lib/toast";
import { OfflineBanner } from "@/components/OfflineBanner";
import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";

export const Route = createRootRoute({
  component: () => (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-black"
      >
        Skip to content
      </a>
      <TopBar />
      <OfflineBanner />
      <main id="main" className="mx-auto min-h-[calc(100dvh-3.5rem)] w-full max-w-xl flex-1 px-4 pt-5">
        <Outlet />
      </main>
      <Footer />
      <ToastHost />
    </div>
  ),
  notFoundComponent: () => (
    <div className="py-16 text-center">
      <p className="text-lg">This page faded away.</p>
      <a href="/" className="mt-3 inline-block underline underline-offset-4">
        Back to Echo
      </a>
    </div>
  ),
});
