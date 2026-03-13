import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { products } from '@/lib/data'

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cfuorfmyskracfqtjnqd.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_publishable_toslpYWSPvnZlKXWCwO4FQ_grHISVkf'
const supabase = createClient(supabaseUrl, supabaseKey)

// Gemini configuration
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

export async function POST(req: Request) {
  try {
    const { message, user_id } = await req.json()

    if (!message || !user_id) {
      return NextResponse.json({ error: 'Missing message or user_id' }, { status: 400 })
    }

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      console.warn("GEMINI_API_KEY is missing or is placeholder. Falling back to simple simulator.")
      return handleSimulatedResponse(message, user_id)
    }

    // --- STEP 1: RETRIEVE PRODUCT DATA (RAG CONTEXT) ---
    // We use the local products list as our "database" for this lab.
    // You can also filter this list based on keywords in the message for better efficiency.
    const relevantProducts = products.filter(p => 
      p.name.toLowerCase().includes(message.toLowerCase()) || 
      p.description.toLowerCase().includes(message.toLowerCase())
    ).slice(0, 5)

    // If no specific keyword matches, provide a general context of top products
    const finalContext = relevantProducts.length > 0 ? relevantProducts : products.slice(0, 5)
    
    const dbContext = JSON.stringify(finalContext.map(p => ({
      name: p.name,
      price: p.price,
      description: p.description
    })))

    // --- STEP 2: CONFIGURE GEMINI WITH RAG PROMPT ---
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })
      
      const systemPrompt = `
        Bạn là nhân viên chăm sóc khách hàng của cửa hàng Apple Store.
        Quy tắc TỐI THƯỢNG:
        1. Bạn CHỈ ĐƯỢC PHÉP sử dụng thông tin từ "Dữ liệu cơ sở dữ liệu" dưới đây để trả lời khách. 
        2. Tuyệt đối không tự bịa ra sản phẩm, không tự bịa ra giá hoặc tính năng không có trong dữ liệu.
        3. Nếu khách hỏi về một sản phẩm không có trong dữ liệu dưới đây, hãy xin lỗi và nói rằng cửa hàng hiện không có hoặc không tìm thấy thông tin sản phẩm đó.
        4. Hãy trả lời bằng tiếng Việt, phong cách lịch sự, thân thiện và chuyên nghiệp.
        5. Nếu khách hỏi chung chung như "Chào shop" hoặc "Bạn là ai", hãy tự giới thiệu là AI Assistant của Apple Store và sẵn sàng tư vấn sản phẩm.

        [Dữ liệu cơ sở dữ liệu hiện tại của cửa hàng]:
        ${dbContext}

        [Câu hỏi của khách hàng]:
        "${message}"
      `

      // Generate response
      const result = await model.generateContent(systemPrompt)
      const aiResponseText = result.response.text()

      // --- STEP 3: PERSIST AI RESPONSE TO SUPABASE ---
      const { error: insertError } = await supabase.from('messages').insert({
        user_id: user_id,
        content: aiResponseText,
        sender_type: 'ai'
      })

      if (insertError) throw insertError

      return NextResponse.json({ success: true, response: aiResponseText })
    } catch (aiError: any) {
      console.error("Gemini Error or Auth Error:", aiError.message)
      // If AI fails (invalid key, quota, etc.), fallback to simulator
      return handleSimulatedResponse(message, user_id)
    }
  } catch (error) {
    console.error('Final API Error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// Fallback logic if API key is not provided
async function handleSimulatedResponse(message: string, user_id: string) {
  let aiResponse = "Xin lỗi, tôi gặp chút lỗi kỹ thuật. Vui lòng kiểm tra API Key của Gemini."
  const lowerMsg = message.toLowerCase()
  if (lowerMsg.includes('giá') || lowerMsg.includes('bao nhiêu')) {
    aiResponse = "Chào bạn! Hiện tại Iphone 17 Pro Max có giá 37.690.000 VNĐ. Bạn có muốn tư vấn thêm không?"
  } else if (lowerMsg.includes('hi') || lowerMsg.includes('chào')) {
    aiResponse = "Chào bạn! Tôi là trợ lý ảo của Apple Store. Tôi có thể giúp gì cho bạn?"
  }

  await new Promise(resolve => setTimeout(resolve, 800))

  await supabase.from('messages').insert({
    user_id: user_id,
    content: aiResponse,
    sender_type: 'ai'
  })

  return NextResponse.json({ success: true, response: aiResponse })
}
