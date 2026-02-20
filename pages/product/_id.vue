<template>
  <div class="font-sans text-gray-900">
    <div class="container mx-auto px-4 py-10">
      <nuxt-link to="/" class="inline-flex items-center text-gray-500 hover:text-black mb-6">
        ← กลับไปหน้าแรก
      </nuxt-link>

      <div v-if="!product" class="text-center py-20 text-red-500">
        ไม่พบข้อมูลสินค้า
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-10">
        
        <div class="bg-gray-100 rounded-xl overflow-hidden shadow-sm aspect-w-1 aspect-h-1">
          <img :src="product.image_url" :alt="product.name" class="w-full h-full object-cover object-center" />
        </div>

        <div>
          <p class="text-sm text-gray-500 mb-2">{{ product.category }}</p>
          <h1 class="text-4xl font-black mb-4">{{ product.name }}</h1>
          <p class="text-2xl font-bold mb-6">฿{{ product.price.toLocaleString() }}</p>

          <p class="text-gray-600 mb-8 leading-relaxed">
            {{ product.description || 'ไม่มีรายละเอียดสินค้า' }}
          </p>

      

          <button 
            @click="addToCart"
            class="w-full bg-black text-white py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition transform active:scale-95 shadow-lg"
          >
            เพิ่มเข้าตะกร้า
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  // 1. ดึงข้อมูลสินค้า
  async asyncData({ params, $supabase, error }) {
    try {
      const { data, error: dbError } = await $supabase
        .from('products')
        .select('*')
        .eq('id', params.id)
        .single()

      if (dbError) throw dbError
      return { product: data }
    } catch (e) {
      error({ statusCode: 404, message: 'Product not found' })
    }
  },


  // 3. ฟังก์ชันการทำงาน
  methods: {
    addToCart() {
      const item = {
        ...this.product,
        size: this.selectedSize
      }
      
      this.$store.dispatch('cart/addItem', item)
      
      // แจ้งเตือนสำเร็จ (SweetAlert2)
      this.$swal.fire({
        icon: 'success',
        title: 'เรียบร้อย!',
        text: `เพิ่ม ${this.product.name} ลงตะกร้าแล้ว`,
        showConfirmButton: false,
        timer: 1500
      })
    }
  }
}
</script>