<script setup>
import { ref, onMounted } from 'vue';
import { v4 as uuidv4 } from 'uuid';
import ChatBox from './components/ChatBox.vue';
import FileUpload from './components/FileUpload.vue';
import { MessageSquare, FileText } from 'lucide-vue-next';

const sessionId = ref('');
const showUpload = ref(false);

onMounted(() => {
  // Try to recover session or create new
  let stored = localStorage.getItem('chat_session_id');
  if (!stored) {
    stored = uuidv4();
    localStorage.setItem('chat_session_id', stored);
  }
  sessionId.value = stored;
});

const clearSession = () => {
    localStorage.removeItem('chat_session_id');
    sessionId.value = uuidv4();
    localStorage.setItem('chat_session_id', sessionId.value);
    window.location.reload(); 
};
</script>

<template>
  <div class="flex h-screen flex-col bg-gray-100">
    <!-- Header -->
    <header class="flex items-center justify-between bg-white px-6 py-4 shadow-sm border-b border-gray-200">
      <div class="flex items-center space-x-2">
         <div class="bg-black text-white p-1 rounded">
            <MessageSquare class="h-6 w-6" />
         </div>
         <h1 class="text-xl font-bold text-gray-800">Ollama Web App</h1>
      </div>
      <div class="flex items-center space-x-4">
        <button 
            @click="clearSession" 
            class="text-sm text-gray-500 hover:text-red-500 transition-colors"
        >
            New Session
        </button>
        <button 
            @click="showUpload = !showUpload"
            class="flex items-center space-x-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none"
        >
            <FileText class="h-4 w-4" />
            <span>{{ showUpload ? 'Back to Chat' : 'Upload Docs' }}</span>
        </button>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 overflow-hidden relative">
      <div class="h-full w-full max-w-4xl mx-auto p-4">
         <Transition name="fade" mode="out-in">
            <FileUpload 
                v-if="showUpload" 
                :session-id="sessionId" 
                @upload-complete="showUpload = false"
            />
            <ChatBox 
                v-else 
                :session-id="sessionId" 
            />
         </Transition>
      </div>
    </main>
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

