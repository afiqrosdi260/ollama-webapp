<script setup>
import { ref } from 'vue';
import axios from 'axios';
import { Upload, X, FileText, CheckCircle, AlertCircle } from 'lucide-vue-next';

const props = defineProps({
  sessionId: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['upload-complete']);

const fileInput = ref(null);
const selectedFile = ref(null);
const isUploading = ref(false);
const error = ref(null);
const success = ref(null);

const triggerSelect = () => {
    fileInput.value.click();
};

const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
        selectedFile.value = file;
        error.value = null;
        success.value = null;
    }
};

const clearFile = () => {
    selectedFile.value = null;
    if (fileInput.value) fileInput.value.value = '';
};

const uploadFile = async () => {
    if (!selectedFile.value) return;

    isUploading.value = true;
    error.value = null;

    const formData = new FormData();
    formData.append('file', selectedFile.value);
    formData.append('session_id', props.sessionId);

    try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
        await axios.post(`${baseUrl}/upload`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        success.value = "File processed and context updated successfully!";
        selectedFile.value = null;
        setTimeout(() => {
            emit('upload-complete');
        }, 1500);
    } catch (err) {
        error.value = err.response?.data?.detail || "Upload failed. Please try again.";
    } finally {
        isUploading.value = false;
    }
};
</script>

<template>
    <div class="flex flex-col items-center justify-center h-full bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div class="w-full max-w-md space-y-6">
            <div class="text-center">
                <h2 class="text-2xl font-bold text-gray-900">Upload Document</h2>
                <p class="mt-2 text-sm text-gray-500">Upload PDF or Images to add context to your chat.</p>
            </div>

            <!-- Upload Area -->
            <div 
                class="mt-2 flex justify-center rounded-lg border border-dashed border-gray-900/25 px-6 py-10 hover:bg-gray-50 transition-colors cursor-pointer"
                @click="triggerSelect"
                v-if="!selectedFile"
            >
                <div class="text-center">
                    <Upload class="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />
                    <div class="mt-4 flex text-sm leading-6 text-gray-600">
                        <span class="relative cursor-pointer rounded-md bg-white font-semibold text-blue-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 hover:text-blue-500">
                            Upload a file
                        </span>
                        <p class="pl-1">or drag and drop</p>
                    </div>
                    <p class="text-xs leading-5 text-gray-600">PDF, PNG, JPG up to 10MB</p>
                </div>
            </div>

            <!-- Selected File -->
            <div v-else class="bg-gray-50 p-4 rounded-lg flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <FileText class="h-8 w-8 text-blue-500" />
                    <div class="text-sm">
                        <p class="font-medium text-gray-900 truncate max-w-[200px]">{{ selectedFile.name }}</p>
                        <p class="text-gray-500">{{ (selectedFile.size / 1024 / 1024).toFixed(2) }} MB</p>
                    </div>
                </div>
                <button @click.stop="clearFile" class="text-gray-400 hover:text-red-500">
                    <X class="h-5 w-5" />
                </button>
            </div>

            <!-- Actions -->
            <div v-if="selectedFile" class="flex justify-end">
                <button 
                    @click="uploadFile" 
                    :disabled="isUploading"
                    class="rounded-md bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                    <span v-if="isUploading">Processing...</span>
                    <span v-else>Extract & Save</span>
                </button>
            </div>

            <!-- Feedback -->
            <div v-if="error" class="rounded-md bg-red-50 p-4">
                <div class="flex">
                    <AlertCircle class="h-5 w-5 text-red-400" />
                    <div class="ml-3">
                        <h3 class="text-sm font-medium text-red-800">Error</h3>
                        <div class="mt-2 text-sm text-red-700">{{ error }}</div>
                    </div>
                </div>
            </div>

            <div v-if="success" class="rounded-md bg-green-50 p-4">
                <div class="flex">
                    <CheckCircle class="h-5 w-5 text-green-400" />
                    <div class="ml-3">
                        <h3 class="text-sm font-medium text-green-800">Success</h3>
                        <div class="mt-2 text-sm text-green-700">{{ success }}</div>
                    </div>
                </div>
            </div>

            <input 
                type="file" 
                ref="fileInput" 
                class="hidden" 
                accept=".pdf,.png,.jpg,.jpeg" 
                @change="handleFileChange"
            />
        </div>
    </div>
</template>

