import React from 'react'

const Login = () => {
    const loginHandler = (e) => {
        console.log(e);
    }
  return (
    <div>
        <form onSubmit={loginHandler(e)}>
            <input placeholder='Name' id='name' />
            <input placeholder='Phone' id='phone' type='number'/>
            <button type='submit'></button>
        </form>
    </div>
  )
}

export default Login