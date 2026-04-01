/**
 * 二进制读取工具类 - 封装缓冲读取逻辑，自动管理偏移量
 */
class BufferReader {
  private view: DataView
  private _offset: number

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer)
    this._offset = 0
  }

  readUInt32(): number {
    this.checkRemaining(4, 'readUInt32')
    const value = this.view.getUint32(this._offset, false) // false = BE
    this._offset += 4
    return value
  }

  readUInt16(): number {
    this.checkRemaining(2, 'readUInt16')
    const value = this.view.getUint16(this._offset, false)
    this._offset += 2
    return value
  }

  readUInt8(): number {
    this.checkRemaining(1, 'readUInt8')
    const value = this.view.getUint8(this._offset)
    this._offset += 1
    return value
  }

  readString(length: number): string {
    this.checkRemaining(length, 'readString')
    const bytes = new Uint8Array(this.view.buffer, this._offset, length)
    this._offset += length

    return new TextDecoder('utf-8').decode(bytes).replace(/\u0000/g, '')
  }

  skip(bytes: number): void {
    this.checkRemaining(bytes, 'skip')
    this._offset += bytes
  }

  hasRemaining(size?: number): boolean {
    if (size === undefined) {
      return this._offset < this.view.byteLength
    }
    return this._offset + size <= this.view.byteLength
  }

  getRemainingBytes(): number {
    return Math.max(0, this.view.byteLength - this._offset)
  }

  getOffset(): number {
    return this._offset
  }

  setOffset(offset: number): void {
    if (offset < 0 || offset > this.view.byteLength) {
      throw new Error(`Invalid offset: ${offset}`)
    }
    this._offset = offset
  }

  getLength(): number {
    return this.view.byteLength
  }

  private checkRemaining(required: number, op: string) {
    const remaining = this.getRemainingBytes()
    if (remaining < required) {
      throw new Error(`Buffer underflow in ${op}: need ${required}, left ${remaining}`)
    }
  }

  safeRead<T>(fn: () => T, def: T): T {
    try {
      return fn()
    } catch {
      return def
    }
  }

  reset(): void {
    this._offset = 0
  }
}

/**
 * 位操作工具类
 */
class BitUtil {
  static getBit(value: number, bitIndex: number): number {
    return (value >> bitIndex) & 1
  }

  static setBit(value: number, bitIndex: number, bitValue: number): number {
    if (bitValue === 1) {
      return value | (1 << bitIndex)
    } else {
      return value & ~(1 << bitIndex)
    }
  }

  static toggleBit(value: number, bitIndex: number): number {
    return value ^ (1 << bitIndex)
  }

  static isBitSet(value: number, bitIndex: number): boolean {
    return ((value >> bitIndex) & 1) === 1
  }

  static getBits(value: number, startBit: number, endBit: number): number {
    const mask = (1 << (endBit - startBit)) - 1
    return (value >> startBit) & mask
  }
}

export { BufferReader, BitUtil }
