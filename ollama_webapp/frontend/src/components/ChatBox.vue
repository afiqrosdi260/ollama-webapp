<script setup>
import { ref, nextTick, watch } from 'vue';
import { Send, User, Bot, Loader2 } from 'lucide-vue-next';
import { marked } from 'marked';

const props = defineProps({
  sessionId: {
    type: String,
    required: true
  }
});

const messages = ref([]);
const userInput = ref('');
const isLoading = ref(false);
const messagesContainer = ref(null);

const scrollToBottom = async () => {
    await nextTick();
    if (messagesContainer.value) {
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
};

const sendMessage = async () => {
    const text = userInput.value.trim();
    if (!text || isLoading.value) return;

    // Add User Message
    messages.value.push({
        role: 'user',
        content: text
    });
    userInput.value = '';
    isLoading.value = true;
    await scrollToBottom();

    try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
        
        // Add placeholder for assistant
        const assistantMsgIndex = messages.value.push({
            role: 'assistant',
            content: ''
        }) - 1;

        const response = await fetch(`${baseUrl}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                session_id: props.sessionId,
                message: text
            })
        });

        if (!response.ok) throw new Error('Network response was not ok');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            // Clean up potentially weird SSE formatting if using a strict SSE library, 
            // but our backend sends raw text chunks mostly.
            // If backend used "data: " prefix strictly, we'd parse it. 
            // Our backend implementation: yield chunk directly or checks.
            // Wait, I implemented StreamingResponse(response_generator(), media_type="text/event-stream")
            // But the generator yields raw strings. Browsers are good at reading this.
            
            messages.value[assistantMsgIndex].content += chunk;
            scrollToBottom();
        }

    } catch (e) {
        messages.value.push({
            role: 'system',
            content: `Error: ${e.message}`
        });
    } finally {
        isLoading.value = false;
        scrollToBottom();
    }
};

// Auto-resize textarea could go here
</script>

<template>
    <div class="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <!-- Messages Area -->
        <div ref="messagesContainer" class="flex-1 overflow-y-auto p-4 space-y-6">
            <div v-if="messages.length === 0" class="flex h-full items-center justify-center text-gray-400">
                <div class="text-center">
                    <Bot class="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Start a conversation or upload a document.</p>
                </div>
            </div>

            <div 
                v-for="(msg, index) in messages" 
                :key="index"
                class="flex space-x-4"
                :class="msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''"
            >
                <div 
                    class="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0"
                    :class="msg.role === 'user' ? 'bg-blue-600' : 'bg-green-600'"
                >
                    <User v-if="msg.role === 'user'" class="h-5 w-5 text-white" />
                    <Bot v-else class="h-5 w-5 text-white" />
                </div>
                
                <div 
                    class="max-w-[80%] rounded-lg px-4 py-2 text-sm leading-relaxed overflow-x-auto"
                    :class="msg.role === 'user' ? 'bg-blue-50 text-blue-900' : 'bg-gray-50 text-gray-800 border border-gray-100'"
                >
                    <div v-if="msg.role === 'assistant'" v-html="marked.parse(msg.content)"></div>
                    <div v-else>{{ msg.content }}</div>
                </div>
            </div>
        </div>

        <!-- Input Area -->
        <div class="border-t border-gray-200 p-4 bg-gray-50">
            <div class="relative flex items-end rounded-md shadow-sm ring-1 ring-inset ring-gray-300 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-600 bg-white">
                <textarea 
                    v-model="userInput"
                    @keydown.enter.prevent="sendMessage"
                    rows="2" 
                    class="block w-full resize-none border-0 bg-transparent py-2.5 px-3 text-gray-900 placeholder:text-gray-400 focus:ring-0 sm:text-sm sm:leading-6" 
                    placeholder="Type your message..."
                ></textarea>
                <button 
                    @click="sendMessage" 
                    :disabled="isLoading || !userInput.trim()"
                    class="absolute right-2 bottom-2 p-1.5 rounded-full text-blue-600 hover:bg-blue-50 disabled:opacity-50 disabled:hover:bg-transparent transition-colors"
                >
                    <Loader2 v-if="isLoading" class="h-5 w-5 animate-spin" />
                    <Send v-else class="h-5 w-5" />
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
/* Markdown Styles override */
:deep(p) {
    margin-bottom: 0.5em;
}
:deep(pre) {
    background-color: #1f2937;
    color: #e5e7eb;
    padding: 1rem;
    border-radius: 0.5rem;
    overflow-x: auto;
    margin: 0.5rem 0;
}
:deep(code) {
    font-family: monospace;
}
</style>

