"use client";

import type { ReactNode } from "react";
import { openAssistantAction } from "./actions";
import { ChatList } from "@/components/chat/chat-list";
import { NewChat } from "@/components/chat/new-chat";
import { Icon3D } from "@/components/icon3d";
import { Loader } from "@/lib/client-page";
import { listChats } from "@/lib/data/chat";
import { requireSession, todaySP } from "@/lib/data/session";
import { listStaff } from "@/lib/data/work";

// Lista de conversas fixa à esquerda; a conversa aberta ocupa o resto.
// No celular, uma coisa de cada vez.
export default function ChatLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[calc(100dvh-6.75rem)] min-h-[28rem] gap-4 sm:h-[calc(100dvh-7.25rem)] md:h-[var(--chat-h,calc(100dvh-2.5rem))]">
      <Loader
        deps={[]}
        fallback={<aside className="widget hidden w-[22rem] shrink-0 lg:block" aria-busy="true" />}
        load={async () => {
          const session = await requireSession();
          const [chats, staff, today] = await Promise.all([
            listChats(session.isStaff),
            session.isStaff ? listStaff() : Promise.resolve([]),
            todaySP(),
          ]);
          const others = [...new Map(staff.filter((s) => s.user_id !== session.userId).map((s) => [s.user_id, s])).values()];
          return (
            <ChatList chats={chats} today={today} isStaff={session.isStaff} actions={
              session.isStaff ? (
                <>
                  <button type="button" onClick={() => void openAssistantAction()} title="Assistente Bunker" aria-label="Conversar com o assistente" className="tile size-10 bg-tint-purple text-lg transition hover:-translate-y-0.5"><Icon3D e="🤖" /></button>
                  <NewChat staff={others} />
                </>
              ) : undefined
            } />
          );
        }}
      />
      {children}
    </div>
  );
}
