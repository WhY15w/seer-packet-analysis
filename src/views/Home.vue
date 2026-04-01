<template>
  <div class="md:h-screen min-h-screen h-auto w-full bg-[#f0f0f0] p-2 sm:p-4 select-none">
    <div
      class="bg-[#f0f0f0] w-full h-full min-h-full border border-gray-300 shadow-md rounded-md p-3 sm:p-4 text-[13px] font-sans text-black flex flex-col gap-4 overflow-y-auto"
    >
      <!-- Top Row: Title & Input -->
      <div class="flex flex-col sm:flex-row items-start gap-2 shrink-0">
        <label class="whitespace-nowrap sm:pt-2 font-semibold sm:font-normal">请输入封包：</label>

        <Textarea
          v-model="rawPacket"
          class="w-full sm:h-12 h-20 max-h-40 border-gray-400 p-2 bg-white focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm font-mono text-xs shadow-none flex-1"
          spellcheck="false"
        />
      </div>

      <!-- Action buttons -->
      <div class="flex flex-wrap gap-3 sm:gap-4 items-center shrink-0">
        <Button
          @click="decompose"
          variant="outline"
          class="shadow-sm font-semibold h-8 px-4 sm:px-6 w-full sm:w-auto"
        >
          封包分解
        </Button>
        <Button
          @click="toggleDecimal"
          variant="outline"
          class="border-gray-300 shadow-sm h-8 px-4 sm:px-6 w-full sm:w-auto"
        >
          转为{{ isDecimal ? '十六' : '十' }}进制
        </Button>
      </div>

      <!-- Main Body -->
      <div class="flex flex-col md:flex-row gap-4 md:gap-6 mt-2 flex-1 md:min-h-0">
        <!-- Left Column: Header Attributes -->
        <div class="w-full md:w-64 flex flex-col justify-start gap-3 md:gap-6 py-1 shrink-0">
          <div class="flex items-center gap-2">
            <span class="w-20 text-right shrink-0">封包长度：</span>
            <Input
              :model-value="dispLength"
              readonly
              class="flex-1 border-gray-400 h-8 px-2 bg-white font-mono text-xs focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm shadow-none"
            />
          </div>
          <div class="flex items-center gap-2">
            <span class="w-20 text-right shrink-0">版本号：</span>
            <Input
              :model-value="dispVersion"
              readonly
              class="flex-1 border-gray-400 h-8 px-2 bg-white font-mono text-xs focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm shadow-none"
            />
          </div>
          <div class="flex items-center gap-2">
            <span class="w-20 text-right text-red-600 font-bold shrink-0"> *命令号： </span>
            <Input
              :model-value="dispCommand"
              readonly
              class="flex-1 border-gray-400 h-8 px-2 bg-white font-mono text-xs focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm shadow-none"
            />
          </div>
          <div class="flex items-center gap-2">
            <span class="w-20 text-right shrink-0">米米号：</span>
            <Input
              :model-value="dispUser"
              readonly
              class="flex-1 border-gray-400 h-8 px-2 bg-white font-mono text-xs focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm shadow-none"
            />
          </div>
          <div class="flex items-center gap-2">
            <span class="w-20 text-right shrink-0">序列号：</span>
            <Input
              :model-value="dispSequence"
              readonly
              class="flex-1 border-gray-400 h-8 px-2 bg-white font-mono text-xs focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm shadow-none"
            />
          </div>
        </div>

        <!-- Right Column: Body Attributes -->
        <div class="flex-1 flex flex-col gap-2 min-w-0 md:min-h-0 min-h-75">
          <div class="flex justify-between items-center h-6 pr-2 shrink-0">
            <span class="text-red-600 font-bold">*封包主体参数：</span>
          </div>

          <div class="flex flex-col sm:flex-row gap-2 h-full pb-1 md:min-h-0">
            <!-- 4 Bytes List -->
            <div class="flex-1 flex flex-col h-full gap-1 min-h-37.5 sm:min-h-0">
              <span class="shrink-0">按4字节划分</span>
              <Textarea
                class="flex-1 border-gray-400 bg-white p-2 resize-none focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm font-mono text-sm whitespace-pre overflow-auto leading-relaxed shadow-none max-h-60 sm:max-h-full"
                readonly
                :model-value="text4Bytes"
              />
            </div>

            <!-- 2 Bytes List -->
            <div class="flex-1 flex flex-col h-full gap-1 min-h-37.5 sm:min-h-0">
              <span class="shrink-0">按2字节划分</span>
              <Textarea
                class="flex-1 border-gray-400 bg-white p-2 resize-none focus-visible:ring-0 focus-visible:border-gray-500 rounded-sm font-mono text-sm whitespace-pre overflow-auto leading-relaxed shadow-none max-h-60 sm:max-h-full"
                readonly
                :model-value="text2Bytes"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { BufferReader } from '@/utils/reader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'vue-sonner'

const rawPacket = ref('')

const packetLength = ref<number | null>(null)
const version = ref<number | null>(null)
const commandId = ref<number | null>(null)
const userId = ref<number | null>(null)
const sequence = ref<number | null>(null)
const bodyBufferArray = ref<Uint8Array>(new Uint8Array(0))

const isDecimal = ref(false)

const hexToArrayBuffer = (hex: string): ArrayBuffer => {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2))
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16)
  }
  return bytes.buffer
}

const formatNumber = (val: number | null, hexPaddings: number, asDecimal: boolean) => {
  if (val === null) return ''
  if (asDecimal) {
    return val.toString() // 10进制
  }
  return val.toString(16).toUpperCase().padStart(hexPaddings, '0') // 16进制
}

const parseHex = (hexStr: string, asDecimal: boolean) => {
  if (!hexStr) return ''
  if (asDecimal) {
    return parseInt(hexStr, 16).toString()
  }
  return hexStr.toUpperCase()
}

const decompose = () => {
  const str = rawPacket.value.replace(/\s+/g, '')
  if (str.length < 34) {
    toast.warning('封包长度不足，无法解析')
    return
  }

  // 转换十六进制到ArrayBuffer
  const buffer = hexToArrayBuffer(str)
  const reader = new BufferReader(buffer)

  try {
    packetLength.value = reader.readUInt32() // 4 bytes
    version.value = reader.readUInt8() // 1 byte
    commandId.value = reader.readUInt32() // 4 bytes
    userId.value = reader.readUInt32() // 4 bytes
    sequence.value = reader.readUInt32() // 4 bytes

    const remainingBytes = reader.getRemainingBytes()
    if (remainingBytes > 0) {
      const offset = reader.getOffset()
      bodyBufferArray.value = new Uint8Array(buffer, offset, remainingBytes)
    } else {
      bodyBufferArray.value = new Uint8Array(0)
    }

    isDecimal.value = false
  } catch (e: any) {
    toast.error('解析封包出错: ' + e.message)
  }
}

const toggleDecimal = () => {
  if (packetLength.value === null) return
  isDecimal.value = !isDecimal.value
}

const dispLength = computed(() => formatNumber(packetLength.value, 8, isDecimal.value))
const dispVersion = computed(() => formatNumber(version.value, 2, isDecimal.value))
const dispCommand = computed(() => formatNumber(commandId.value, 8, isDecimal.value))
const dispUser = computed(() => formatNumber(userId.value, 8, isDecimal.value))
const dispSequence = computed(() => formatNumber(sequence.value, 8, isDecimal.value))

// 主体内容还原为Hex，用于按原有逻辑4字节和2字节划分显示
const bodyHexStr = computed(() => {
  return Array.from(bodyBufferArray.value)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
})

const text4Bytes = computed(() => {
  const hex = bodyHexStr.value
  if (!hex) return ''
  const chunks = []
  for (let i = 0; i < hex.length; i += 8) {
    let chunk = hex.substring(i, i + 8)
    chunk = chunk.padEnd(8, '0')
    chunks.push(chunk)
  }
  return chunks.map((c, idx) => `[${idx + 1}]   ${parseHex(c, isDecimal.value)}`).join('\n')
})

const text2Bytes = computed(() => {
  const hex = bodyHexStr.value
  if (!hex) return ''
  const chunks = []
  for (let i = 0; i < hex.length; i += 8) {
    let chunk = hex.substring(i, i + 8)
    chunk = chunk.padEnd(8, '0')
    chunks.push(chunk)
  }
  return chunks
    .map((c, idx) => {
      const half1 = c.substring(0, 4)
      const half2 = c.substring(4, 8)
      const t1 = parseHex(half1, isDecimal.value)
      const t2 = parseHex(half2, isDecimal.value)
      return `[${idx + 1}]   ${t1}\n      ${t2}`
    })
    .join('\n')
})
</script>
