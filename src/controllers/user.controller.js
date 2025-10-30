import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { User } from './../models/user.model.js';
import  jwt  from 'jsonwebtoken';

const generateAcessAndRefreshTokens = async(userId) => {
    try {
        const user = User.findById(userId);
        const accessToken = user.generateAcessToken();
        const refreshToken = user.generateRefreshToken()
        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave: false})

        return{accessToken,refreshToken}

    } catch (error) {
        throw new ApiError(500, "something went wrong while generating refresh and access token")
    }
}

const registerUser = asyncHandler (async (req,res) =>{
    // console.log(req.body)
    const {fullName,email,password,username} = req.body;
    // console.log("fullName : " , fullName)
    if(
        [fullName, email, username, password].some((field)=>field?.trim()=== "")
    ){
        throw new ApiError(400, "all fields are required")
    }

    const existedUser =await User.findOne({
        $or : [{ username } , { email } ]
    })

    if(existedUser){
        throw new ApiError(409, "user already exists")
    }

    const avatarLocalPath = req.files?.avatar[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if(!avatarLocalPath ){
        throw new ApiError(400, "avatar also needed in local files");
    }
    
    const avatar = await uploadOnCloudinary(avatarLocalPath)
    let coverImage = "";
    if(coverImageLocalPath){
        const uploadedCover = await uploadOnCloudinary(coverImageLocalPath);
        if(uploadedCover){
            coverImage= uploadedCover.url;
        }
    }
    
    if(!avatar){
        throw new ApiError(400, "avatar also needed on cloduinary");
    }

    const user = await User.create({
        fullName,
        avatar: avatar.url,
        coverImage,
        email,
        password,
        username: username.toLowerCase()
    })

    const createdUser = await  User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500, "something went wrong while creating user");
    }

    return res.status(201, res.json(
        new ApiResponse(200, createdUser, "user created successfully")
    ))

})


const loginUser = asyncHandler(async(req,res)=>{
    const {email,password,username} = req.body

    if(username || !email){
        throw new ApiError(400, "username or email is required");
    }

    const user = await User.findOne({
        $or: [{username} , {email}]
    })

    if(!user){
        throw new ApiError(404, " user doesnt exists")
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid){
        throw new ApiError(401, "invalid user crediantals")
    }
    
    const {accessToken, refreshToken} = await generateAcessAndRefreshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options ={
        httpOnly : true,
        secure: true
    }

    return res.status(200)
    .cookie("access token", accessToken , options)
    .cookie("refresh token", refreshToken, options)
    .json(
        new ApiResponse(
            200,
            {
                user: loggedInUser,accessToken, refreshToken
            },
            "User logged in succesfully"
        )
    )
})

const logOutUser = asyncHandler(async(req,res)=>{

})

const RefreshAccessToken = asyncHandler(async(req,res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if(!incomingRefreshToken){
        throw new ApiError(401, "unauthorized request")
    }

    const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)

    const user = await User.findById(decodedToken?._id)

    if(!user){
        throw new ApiError(401, " invalid token ")
    }

    if(incomingRefreshToken != user?.refreshToken){
        throw new ApiError(401, "refresh token is expired or used");
    }

    const options = {
        httpOnly : true,
        secure: true
    }

    const {access , refresh } = await generateAcessAndRefreshTokens(user._id)

    return res.status(200).cookie("accessToken" , access)
    .cookie("refresh token" , refresh)
    .json(
        new ApiResponse(
            200,
            {access, refresh}
        )
    )
})

const changeCurrentPassowrd = asyncHandler(async(req,res)=>{
    const {oldPassword,newPassword , confirmPassword} = req.body;

    if(newPassword != confirmPassword){
        throw new ApiError(401, "passowrd dont match")
    }
    
    const user  = await User.findById(req.user?._id);
    const ispassowrdcorrect = await user.isPasswordCorrect(oldPassword)

    if(!ispassowrdcorrect){
        throw new ApiError(401, "invalid request")
    }

    user.password = newPassword
    await user.save({validateBeforeSave : false})

    return res.status(200).json(new ApiResponse(200, {} , "Password changes succesfully"))
})

const getCurrentUser = asyncHandler(async(req,res)=>{
    return res.status(200).json(200, req.user, "current user fetched successfully")
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
    
})

export { registerUser , loginUser , logOutUser , RefreshAccessToken , changeCurrentPassowrd, getCurrentUser};