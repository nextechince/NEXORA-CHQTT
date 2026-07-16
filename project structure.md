nexora-chat/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
├── docker/
│   ├── development/
│   │   ├── Dockerfile.frontend
│   │   ├── Dockerfile.backend
│   │   └── docker-compose.yml
│   └── production/
│       ├── Dockerfile.frontend
│       ├── Dockerfile.backend
│       ├── Dockerfile.nginx
│       ├── nginx.conf
│       └── docker-compose.yml
├── frontend/
│   ├── .env.example
│   ├── .env.local
│   ├── .eslintrc.json
│   ├── .prettierrc
│   ├── jest.config.js
│   ├── next.config.js
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── public/
│   │   ├── favicon.ico
│   │   ├── logo.svg
│   │   ├── logo-dark.svg
│   │   ├── onboarding/
│   │   │   ├── slide1.svg
│   │   │   ├── slide2.svg
│   │   │   └── slide3.svg
│   │   └── icons/
│   └── src/
│       ├── app/
│       │   ├── (auth)/
│       │   │   ├── login/
│       │   │   │   ├── page.tsx
│       │   │   │   └── components/
│       │   │   ├── register/
│       │   │   │   ├── page.tsx
│       │   │   │   └── components/
│       │   │   ├── verify-otp/
│       │   │   │   ├── page.tsx
│       │   │   │   └── components/
│       │   │   └── layout.tsx
│       │   ├── (main)/
│       │   │   ├── chats/
│       │   │   │   ├── [chatId]/
│       │   │   │   │   ├── page.tsx
│       │   │   │   │   └── components/
│       │   │   │   └── page.tsx
│       │   │   ├── groups/
│       │   │   │   ├── [groupId]/
│       │   │   │   │   └── page.tsx
│       │   │   │   └── create/
│       │   │   │       └── page.tsx
│       │   │   ├── channels/
│       │   │   │   ├── [channelId]/
│       │   │   │   │   └── page.tsx
│       │   │   │   └── create/
│       │   │   │       └── page.tsx
│       │   │   ├── calls/
│       │   │   │   ├── page.tsx
│       │   │   │   └── [callId]/
│       │   │   │       └── page.tsx
│       │   │   ├── profile/
│       │   │   │   └── page.tsx
│       │   │   ├── settings/
│       │   │   │   ├── page.tsx
│       │   │   │   └── components/
│       │   │   ├── search/
│       │   │   │   └── page.tsx
│       │   │   └── layout.tsx
│       │   ├── (admin)/
│       │   │   ├── admin/
│       │   │   │   ├── page.tsx
│       │   │   │   ├── users/
│       │   │   │   ├── reports/
│       │   │   │   ├── groups/
│       │   │   │   ├── channels/
│       │   │   │   ├── analytics/
│       │   │   │   └── logs/
│       │   │   └── layout.tsx
│       │   ├── splash/
│       │   │   └── page.tsx
│       │   ├── onboarding/
│       │   │   └── page.tsx
│       │   ├── layout.tsx
│       │   ├── page.tsx
│       │   ├── globals.css
│       │   └── providers.tsx
│       ├── components/
│       │   ├── common/
│       │   │   ├── Button/
│       │   │   ├── Input/
│       │   │   ├── Modal/
│       │   │   ├── Loading/
│       │   │   ├── Avatar/
│       │   │   ├── Badge/
│       │   │   ├── Toast/
│       │   │   ├── Tooltip/
│       │   │   ├── Dropdown/
│       │   │   └── Skeleton/
│       │   ├── layout/
│       │   │   ├── Sidebar/
│       │   │   ├── Header/
│       │   │   ├── Footer/
│       │   │   └── Container/
│       │   ├── chat/
│       │   │   ├── ChatContainer/
│       │   │   ├── ChatHeader/
│       │   │   ├── ChatMessages/
│       │   │   ├── ChatInput/
│       │   │   ├── MessageBubble/
│       │   │   ├── MessageReactions/
│       │   │   ├── TypingIndicator/
│       │   │   ├── EmojiPicker/
│       │   │   ├── GifPicker/
│       │   │   ├── StickerPicker/
│       │   │   ├── FileUpload/
│       │   │   ├── VoiceRecorder/
│       │   │   └── SearchMessages/
│       │   ├── groups/
│       │   │   ├── GroupCard/
│       │   │   ├── GroupMembers/
│       │   │   ├── GroupSettings/
│       │   │   └── GroupInvite/
│       │   ├── channels/
│       │   │   ├── ChannelCard/
│       │   │   ├── ChannelPost/
│       │   │   └── ChannelSubscribers/
│       │   ├── calls/
│       │   │   ├── CallControls/
│       │   │   ├── CallParticipant/
│       │   │   └── CallHistory/
│       │   ├── profile/
│       │   │   ├── ProfileHeader/
│       │   │   ├── ProfileInfo/
│       │   │   └── ProfileSettings/
│       │   ├── settings/
│       │   │   ├── SettingsSidebar/
│       │   │   ├── AccountSettings/
│       │   │   ├── NotificationSettings/
│       │   │   ├── PrivacySettings/
│       │   │   ├── SecuritySettings/
│       │   │   ├── AppearanceSettings/
│       │   │   └── DataSettings/
│       │   └── admin/
│       │       ├── AdminSidebar/
│       │       ├── AdminHeader/
│       │       ├── UserManagement/
│       │       ├── ReportManagement/
│       │       └── AnalyticsDashboard/
│       ├── hooks/
│       │   ├── useAuth.ts
│       │   ├── useSocket.ts
│       │   ├── useChat.ts
│       │   ├── useMessages.ts
│       │   ├── useNotifications.ts
│       │   ├── useCalls.ts
│       │   ├── useGroups.ts
│       │   ├── useChannels.ts
│       │   ├── useMedia.ts
│       │   ├── useSearch.ts
│       │   ├── useTheme.ts
│       │   └── useDebounce.ts
│       ├── store/
│       │   ├── slices/
│       │   │   ├── authSlice.ts
│       │   │   ├── chatSlice.ts
│       │   │   ├── messageSlice.ts
│       │   │   ├── userSlice.ts
│       │   │   ├── groupSlice.ts
│       │   │   ├── channelSlice.ts
│       │   │   ├── callSlice.ts
│       │   │   ├── notificationSlice.ts
│       │   │   ├── uiSlice.ts
│       │   │   └── themeSlice.ts
│       │   ├── index.ts
│       │   └── store.ts
│       ├── services/
│       │   ├── api/
│       │   │   ├── authApi.ts
│       │   │   ├── userApi.ts
│       │   │   ├── chatApi.ts
│       │   │   ├── messageApi.ts
│       │   │   ├── groupApi.ts
│       │   │   ├── channelApi.ts
│       │   │   ├── callApi.ts
│       │   │   ├── mediaApi.ts
│       │   │   ├── notificationApi.ts
│       │   │   └── adminApi.ts
│       │   ├── socket/
│       │   │   ├── socket.service.ts
│       │   │   └── events.ts
│       │   ├── storage/
│       │   │   └── storage.service.ts
│       │   └── notification/
│       │       └── notification.service.ts
│       ├── utils/
│       │   ├── validators/
│       │   │   ├── auth.validator.ts
│       │   │   ├── chat.validator.ts
│       │   │   └── user.validator.ts
│       │   ├── helpers/
│       │   │   ├── date.helper.ts
│       │   │   ├── file.helper.ts
│       │   │   ├── string.helper.ts
│       │   │   └── encryption.helper.ts
│       │   ├── constants/
│       │   │   ├── routes.ts
│       │   │   ├── config.ts
│       │   │   └── messages.ts
│       │   ├── types/
│       │   │   ├── auth.types.ts
│       │   │   ├── chat.types.ts
│       │   │   ├── user.types.ts
│       │   │   ├── group.types.ts
│       │   │   ├── channel.types.ts
│       │   │   ├── call.types.ts
│       │   │   └── api.types.ts
│       │   └── middleware/
│       │       ├── auth.middleware.ts
│       │       ├── rate-limit.middleware.ts
│       │       └── error.middleware.ts
│       ├── lib/
│       │   ├── prisma/
│       │   │   └── client.ts
│       │   ├── redis/
│       │   │   └── client.ts
│       │   ├── socket/
│       │   │   └── server.ts
│       │   └── firebase/
│       │       └── client.ts
│       ├── styles/
│       │   ├── themes/
│       │   │   ├── dark.ts
│       │   │   ├── light.ts
│       │   │   └── index.ts
│       │   └── globals.css
│       └── tests/
│           ├── unit/
│           ├── integration/
│           └── e2e/
└── backend/
    ├── .env.example
    ├── .eslintrc.json
    ├── .prettierrc
    ├── jest.config.js
    ├── package.json
    ├── tsconfig.json
    ├── src/
    │   ├── config/
    │   │   ├── database.ts
    │   │   ├── redis.ts
    │   │   ├── socket.ts
    │   │   ├── aws.ts
    │   │   ├── firebase.ts
    │   │   └── env.ts
    │   ├── controllers/
    │   │   ├── auth.controller.ts
    │   │   ├── user.controller.ts
    │   │   ├── chat.controller.ts
    │   │   ├── message.controller.ts
    │   │   ├── group.controller.ts
    │   │   ├── channel.controller.ts
    │   │   ├── call.controller.ts
    │   │   ├── media.controller.ts
    │   │   ├── notification.controller.ts
    │   │   └── admin.controller.ts
    │   ├── services/
    │   │   ├── auth.service.ts
    │   │   ├── user.service.ts
    │   │   ├── chat.service.ts
    │   │   ├── message.service.ts
    │   │   ├── group.service.ts
    │   │   ├── channel.service.ts
    │   │   ├── call.service.ts
    │   │   ├── media.service.ts
    │   │   ├── notification.service.ts
    │   │   └── admin.service.ts
    │   ├── repositories/
    │   │   ├── user.repository.ts
    │   │   ├── chat.repository.ts
    │   │   ├── message.repository.ts
    │   │   ├── group.repository.ts
    │   │   ├── channel.repository.ts
    │   │   ├── call.repository.ts
    │   │   ├── notification.repository.ts
    │   │   └── admin.repository.ts
    │   ├── models/
    │   │   ├── user.model.ts
    │   │   ├── chat.model.ts
    │   │   ├── message.model.ts
    │   │   ├── group.model.ts
    │   │   ├── channel.model.ts
    │   │   ├── call.model.ts
    │   │   ├── notification.model.ts
    │   │   └── report.model.ts
    │   ├── routes/
    │   │   ├── v1/
    │   │   │   ├── auth.routes.ts
    │   │   │   ├── user.routes.ts
    │   │   │   ├── chat.routes.ts
    │   │   │   ├── message.routes.ts
    │   │   │   ├── group.routes.ts
    │   │   │   ├── channel.routes.ts
    │   │   │   ├── call.routes.ts
    │   │   │   ├── media.routes.ts
    │   │   │   ├── notification.routes.ts
    │   │   │   └── admin.routes.ts
    │   │   └── index.ts
    │   ├── middleware/
    │   │   ├── auth.middleware.ts
    │   │   ├── rate-limit.middleware.ts
    │   │   ├── validation.middleware.ts
    │   │   ├── error.middleware.ts
    │   │   ├── cors.middleware.ts
    │   │   └── helmet.middleware.ts
    │   ├── validators/
    │   │   ├── auth.validator.ts
    │   │   ├── user.validator.ts
    │   │   ├── chat.validator.ts
    │   │   ├── message.validator.ts
    │   │   ├── group.validator.ts
    │   │   ├── channel.validator.ts
    │   │   └── admin.validator.ts
    │   ├── utils/
    │   │   ├── helpers/
    │   │   │   ├── encryption.helper.ts
    │   │   │   ├── token.helper.ts
    │   │   │   ├── otp.helper.ts
    │   │   │   ├── file.helper.ts
    │   │   │   └── date.helper.ts
    │   │   ├── constants/
    │   │   │   ├── roles.ts
    │   │   │   ├── permissions.ts
    │   │   │   └── errors.ts
    │   │   └── types/
    │   │       ├── auth.types.ts
    │   │       ├── user.types.ts
    │   │       └── api.types.ts
    │   ├── socket/
    │   │   ├── handlers/
    │   │   │   ├── auth.handler.ts
    │   │   │   ├── chat.handler.ts
    │   │   │   ├── message.handler.ts
    │   │   │   ├── call.handler.ts
    │   │   │   └── notification.handler.ts
    │   │   ├── middlewares/
    │   │   │   └── auth.middleware.ts
    │   │   └── index.ts
    │   ├── jobs/
    │   │   ├── cron/
    │   │   │   ├── cleanup.job.ts
    │   │   │   └── analytics.job.ts
    │   │   └── queue/
    │   │       ├── notification.queue.ts
    │   │       └── email.queue.ts
    │   ├── app.ts
    │   └── server.ts
    └── prisma/
        ├── schema.prisma
        ├── seed.ts
        └── migrations/