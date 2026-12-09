"use client";

import { Loader, notFound, usePageQuery } from "@/lib/client-page";
import { ChatThread, ThreadHeader } from "@/components/chat/thread";
import { ChatMenu } from "@/components/chat/chat-menu";
import { getChannel, listChats, listMessages } from "@/lib/data/chat";
import { listStaff } from "@/lib/data/work";
import { requireSession, todaySP } from "@/lib/data/session";

const TINT = { canal: "bg-tint-blue font-bold text-primary", direto: "bg-tint-green", projeto: "bg-tint-purple", grupo: "bg-tint-orange" } as const;
const isAdmin = (roles: string[]) => roles.some((r) => r === "owner" || r === "admin");

export default function ChatPage() {
  const query = usePageQuery();
  return (
    <Loader
      deps={[query]}
      load={async () => {
        const session = await requireSession();
        const { id } = query;
        if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
        const [channel, chats, messages, today, staff] = await Promise.all([
          getChannel(id),
          listChats(session.isStaff),
          listMessages(id, session.userId),
          todaySP(),
          session.isStaff ? listStaff() : Promise.resolve([]),
        ]);
        const people = [...new Map(staff.map((s) => [s.user_id, { user_id: s.user_id, full_name: s.full_name }])).values()];
        if (!channel) notFound();
        const summary = chats.find((c) => c.id === id);

        const placeholder = channel.is_assistant
          ? "Pergunte ao assistente"
          : channel.kind === "projeto"
            ? session.isStaff ? `Responder ${summary?.title ?? "o cliente"}` : "Escreva para a equipe da GO Bunker!"
            : channel.kind === "canal" ? `Mensagem em #${channel.name}`
            : channel.kind === "grupo" ? `Mensagem para ${channel.name}`
            : `Mensagem para ${summary?.title ?? "a pessoa"}`;

        return (
          <ChatThread
            key={id}
            channelId={id}
            initialMessages={messages}
            me={{ id: session.userId, name: session.name }}
            today={today}
            placeholder={placeholder}
            assistant={channel.is_assistant ? "auto" : channel.kind === "direto" ? "off" : "mention"}
            header={
              <ThreadHeader
                icon={summary?.icon ?? (channel.kind === "grupo" ? "👥" : "💬")}
                tint={channel.is_assistant ? "bg-tint-purple" : TINT[channel.kind]}
                title={channel.kind === "grupo" ? channel.name ?? "Grupo" : summary?.title ?? "Conversa"}
                subtitle={channel.kind === "projeto" && session.isStaff ? `${summary?.subtitle} · o cliente vê esta conversa` : summary?.subtitle}
                href={channel.project_id ? `/go-there/projeto/?id=${channel.project_id}` : channel.is_assistant && isAdmin(session.roles) ? "/bunker-chat/treinar" : undefined}
                hrefLabel={channel.is_assistant ? "Treinar" : undefined}
                color={summary?.color ?? channel.color}
                menu={<ChatMenu channel={channel} me={session.userId} isAdmin={isAdmin(session.roles)} staff={people} />}
              />
            }
          />
        );
      }}
    />
  );
}
