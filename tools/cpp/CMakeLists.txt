cmake_minimum_required(VERSION 3.16)
project(kronoflow_scheduler LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(kronoflow_scheduler
    study_scheduler.cpp
)

target_compile_definitions(kronoflow_scheduler PRIVATE KRONOFLOW_CLI_MAIN=1)

add_executable(kronoflow_stats
    pomodoro_stats.cpp
)

if(MSVC)
    target_compile_options(kronoflow_scheduler PRIVATE /W4)
    target_compile_options(kronoflow_stats PRIVATE /W4)
else()
    target_compile_options(kronoflow_scheduler PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(kronoflow_stats PRIVATE -Wall -Wextra -Wpedantic)
endif()
