function createSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    key,
    256
  )
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function get(apiBaseUrl, endpoint) {
  const response = await fetch(`${apiBaseUrl}/${endpoint}`)

  if (!response.ok) {
    throw new Error('Erro ao obter os dados')
  }

  return await response.json()
}

export async function createUser(apiBaseUrl, { name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const existingResponse = await fetch(
    `${apiBaseUrl}/users?email=${encodeURIComponent(normalizedEmail)}`
  )

  if (!existingResponse.ok) {
    throw new Error('Não foi possível verificar se o email já está registado.')
  }

  const existingUsers = await existingResponse.json()
  if (existingUsers.length > 0) {
    throw new Error('Já existe uma conta com este email.')
  }

  const passwordSalt = createSalt()
  const passwordHash = await hashPassword(password, passwordSalt)
  const user = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    passwordSalt,
    passwordHash,
    badges: [],
    createdAt: new Date().toISOString()
  }

  const response = await fetch(`${apiBaseUrl}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(user)
  })

  if (!response.ok) {
    throw new Error('Não foi possível guardar a conta.')
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    badges: user.badges
  }
}

export async function loginUser(apiBaseUrl, { email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const response = await fetch(
    `${apiBaseUrl}/users?email=${encodeURIComponent(normalizedEmail)}`
  )

  if (!response.ok) {
    throw new Error('Não foi possível verificar o email.')
  }

  const users = await response.json()
  if (users.length === 0) {
    throw new Error('Email ou palavra-passe inválidos.')
  }

  const user = users[0]
  const passwordHash = await hashPassword(password, user.passwordSalt)

  if (passwordHash !== user.passwordHash) {
    throw new Error('Email ou palavra-passe inválidos.')
  }

  return user
}
